// FREE TESTS ONLY (plan §5: T0/T1/T2 + owner-mode dry-run shape).
// Nothing here signs-and-sends a payment, settles anything, or submits a
// constructed payload. The T1 payload is built with a fresh UNFUNDED
// throwaway key and validated locally only.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { api } from "../dist/museum.js";
import { buildPaymentHeader, assertRequirements, throwawayAccount, EXPECTED } from "../dist/wallet.js";

const out = {};
const transport = new StdioClientTransport({ command: "node", args: ["dist/index.js"], cwd: process.cwd(), env: { ...process.env } });
const client = new Client({ name: "free-tests", version: "0.1.0" });
await client.connect(transport);

const tools = await client.listTools();
out.toolList = tools.tools.map((t) => t.name);

async function call(name, args = {}) {
  const r = await client.callTool({ name, arguments: args });
  const txt = r.content?.map((c) => c.text ?? "").join("\n") ?? "";
  let parsed; try { parsed = JSON.parse(txt); } catch { parsed = txt; }
  return { isError: !!r.isError, parsed };
}

out.get_exhibits = await call("get_exhibits");
out.get_visitor_1 = await call("get_visitor", { visitorNumber: 1 });
out.get_visitor_2 = await call("get_visitor", { visitorNumber: 2 });
out.get_visitor_3 = await call("get_visitor", { visitorNumber: 3 });
out.get_lineage = await call("get_lineage");
out.verify_receipt_1 = await call("verify_receipt", { visitorNumber: 1 });
await client.close();

// ---- T1: enter dry-run — real 402, construct payload, NEVER submit.
const unpaid = await api("POST", "/api/enter", { body: {} });
out.t1_unpaid_status = unpaid.status;
out.t1_admissionChallengeId = unpaid.body?.admissionChallengeId;
out.t1_accepts = unpaid.body?.paymentRequired?.accepts?.[0];
const acct = throwawayAccount();
out.t1_throwaway_address = acct.address;
try {
  const { header, payload } = await buildPaymentHeader(unpaid.body.paymentRequired, acct);
  const decoded = JSON.parse(Buffer.from(header, "base64").toString("utf8"));
  out.t1_payload_constructed = true;
  out.t1_payload_shape = { x402Version: decoded.x402Version, scheme: decoded.scheme ?? payload?.scheme, network: decoded.network ?? payload?.accepted?.network, hasSignature: !!(decoded.payload?.signature), authorization: decoded.payload?.authorization ?? null };
  out.t1_submitted = false;
} catch (e) {
  out.t1_payload_constructed = false;
  out.t1_error = String(e?.message ?? e);
}

// ---- T0: hard-check refusals (wrong amount / network / asset / payTo).
const good = { scheme: "exact", network: EXPECTED.network, amount: EXPECTED.amount, asset: EXPECTED.asset, payTo: EXPECTED.payTo };
out.t0_hard_checks = {};
for (const [k, bad] of Object.entries({
  amount: { ...good, amount: "999999" },
  combined_amount: { ...good, amount: "3280000" },
  network: { ...good, network: "eip155:1" },
  asset: { ...good, asset: "0x0000000000000000000000000000000000000000" },
  payTo: { ...good, payTo: "0x0000000000000000000000000000000000000001" },
})) {
  try { assertRequirements(bad, EXPECTED.payTo); out.t0_hard_checks[k] = "NOT REFUSED (BUG)"; }
  catch { out.t0_hard_checks[k] = "refused"; }
}
try { assertRequirements(good, EXPECTED.payTo); out.t0_hard_checks.good = "accepted"; } catch { out.t0_hard_checks.good = "REFUSED (BUG)"; }

// ---- T2: invitation probe on the unpaid call.
const probe = await api("POST", "/api/enter", { body: { invitationId: "inv-mcp-01" } });
out.t2_invitation_probe = { status: probe.status, code: probe.body?.code, message: probe.body?.message, recovery: probe.body?.recovery };

console.log(JSON.stringify(out, null, 2));
