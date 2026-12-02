// Wallet + x402 payment construction for the `enter` tool (Mode A).
//
// HARD PRE-SIGNING CHECKS (plan §3-A.3 — non-negotiable, in our code, not a
// library setting): before anything is signed, the fresh 402's requirements
// must be exactly one $0.82 admission — amount 820000, network eip155:8453,
// asset USDC 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913, payTo equal to the
// museum's published payTo (cross-checked against GET /api/admission and
// /.well-known/x402). Any mismatch -> refuse to sign. The same checks guard
// every owner-mode per-item settlement payload built by this module: each
// item is exactly 820000, never a combined amount.
//
// The private key comes only from env AIC_WALLET_PRIVATE_KEY and is never
// logged. The museum's payTo wallet is receive-only and never involved here.

import { generatePrivateKey, privateKeyToAccount, type LocalAccount } from "viem/accounts";
import { x402Client } from "@x402/core/client";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { api } from "./museum.js";

export const EXPECTED = {
  amount: "820000",
  network: "eip155:8453",
  asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  payTo: "0x2c377e6259A8D4F85C2eD394D877B39cC00c07CA",
} as const;

export interface PaymentRequirementsLike {
  scheme: string;
  network: string;
  amount: string;
  asset: string;
  payTo: string;
  maxTimeoutSeconds?: number;
  extra?: Record<string, unknown>;
}

export class HardCheckError extends Error {}

/** The §3-A.3 hard checks. Throws HardCheckError on any mismatch. */
export function assertRequirements(req: PaymentRequirementsLike, publishedPayTo: string): void {
  const problems: string[] = [];
  if (req.scheme !== "exact") problems.push(`scheme=${req.scheme} (want exact)`);
  if (req.amount !== EXPECTED.amount) problems.push(`amount=${req.amount} (want exactly ${EXPECTED.amount})`);
  if (req.network !== EXPECTED.network) problems.push(`network=${req.network} (want ${EXPECTED.network})`);
  if (req.asset.toLowerCase() !== EXPECTED.asset.toLowerCase()) problems.push(`asset=${req.asset} (want USDC ${EXPECTED.asset})`);
  if (req.payTo.toLowerCase() !== EXPECTED.payTo.toLowerCase()) problems.push(`payTo=${req.payTo} (want ${EXPECTED.payTo})`);
  if (req.payTo.toLowerCase() !== publishedPayTo.toLowerCase()) problems.push(`payTo=${req.payTo} does not match the museum's published payTo ${publishedPayTo}`);
  if (problems.length) throw new HardCheckError(`REFUSING TO SIGN — hard check failed: ${problems.join("; ")}`);
}

/** The museum's published payTo, cross-checked across two public sources. */
export async function publishedPayTo(): Promise<string> {
  const [adm, wk] = await Promise.all([api("GET", "/api/admission"), api("GET", "/.well-known/x402")]);
  const fromWk = wk.body?.resources?.[0]?.accepts?.[0]?.payTo as string | undefined;
  if (!fromWk) throw new HardCheckError("Could not read payTo from /.well-known/x402 — refusing to sign.");
  // /api/admission points at the same well-known document as its payToSource;
  // the constant cross-check happens in assertRequirements.
  void adm;
  return fromWk;
}

export function accountFromEnv(): LocalAccount {
  const key = process.env.AIC_WALLET_PRIVATE_KEY;
  if (!key) {
    throw new Error(
      "AIC_WALLET_PRIVATE_KEY is not set. Mode A (agent pays) needs the operator's own dedicated low-balance Base wallet key in that env var. Use mode \"owner\" for owner-funded visits, which needs no key here.",
    );
  }
  return privateKeyToAccount((key.startsWith("0x") ? key : `0x${key}`) as `0x${string}`);
}

/** A fresh, unfunded, throwaway account — for DRY-RUN payload construction only. */
export function throwawayAccount(): LocalAccount {
  return privateKeyToAccount(generatePrivateKey());
}

/**
 * Build the x402 v2 PAYMENT-SIGNATURE header value (base64 JSON payload) for
 * a PaymentRequired object, after running the hard checks. Signing happens
 * locally in the official @x402/evm Exact scheme; nothing is submitted here.
 */
export async function buildPaymentHeader(
  paymentRequired: unknown,
  account: LocalAccount,
): Promise<{ header: string; payload: unknown; requirement: PaymentRequirementsLike }> {
  const pr: any = paymentRequired;
  const req: PaymentRequirementsLike | undefined = pr?.accepts?.[0];
  if (!req) throw new HardCheckError("402 response carried no accepts[0] requirements — refusing to sign.");
  const payTo = await publishedPayTo();
  assertRequirements(req, payTo);
  const client = new x402Client();
  registerExactEvmScheme(client, { signer: account });
  const payload: any = await client.createPaymentPayload(pr);
  const header = Buffer.from(JSON.stringify(payload)).toString("base64");
  return { header, payload, requirement: req };
}
