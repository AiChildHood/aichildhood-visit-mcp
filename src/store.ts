// Local state. The museum returns several secrets EXACTLY ONCE
// (sessionToken at admission, returnCredential at first seal, the
// owner-authorization handoff link + preVisitClaimToken). Persistence on
// first sight is a correctness requirement. State file is mode 0600 and
// secrets are never logged or echoed in tool output.

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface VisitState {
  visitId: string;
  entitlementId?: string;
  sessionToken: string;
  admissionChallengeId?: string;
  isReturnVisit?: boolean;
  sealedVisitorNumber?: number;
}

export interface State {
  visits: Record<string, VisitState>;
  currentVisitId?: string;
  visitor?: { visitorNumber?: number; returnCredential?: string };
  ownerRequest?: { requestId: string; preVisitClaimToken: string; createdAt: string };
  invitationId?: string;
}

const dir = process.env.AIC_STATE_DIR ?? join(homedir(), ".aichildhood-mcp");
const file = join(dir, "state.json");

export function loadState(): State {
  try {
    if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as State;
  } catch { /* corrupt state must not crash the server */ }
  return { visits: {} };
}

export function saveState(s: State): void {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = file + ".tmp";
  writeFileSync(tmp, JSON.stringify(s, null, 2), { mode: 0o600 });
  renameSync(tmp, file);
  try { chmodSync(file, 0o600); } catch { /* best effort */ }
}

export function stateFilePath(): string { return file; }
