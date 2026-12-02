# "VISIT AI CHILDHOOD" MCP SERVER — BUILD REPORT

**Built:** 2026-11-24 (free phases only, per plan `~/workspace/your_files/aichildhood-mcp-tools-build-plan-2026-11-24.md`)
**Status:** BUILT + FREE-TESTED LIVE. **Nothing paid, nothing settled, nothing published.** The paid end-to-end test (T3) is tonight's owner step — see §6.
**Repo:** `~/workspace/aichildhood-visit-mcp/` — TypeScript, official MCP SDK (`@modelcontextprotocol/sdk` 1.25), stdio transport, package `@aichildhood/visit-mcp`, bin `visit-ai-childhood`, compiles clean (`tsc`), Node ≥ 20.

---

## 1. WHAT WAS BUILT

```
.gitignore  Dockerfile  LICENSE  README.md  SKILL.md  glama.json
package.json  package-lock.json  server.json  smithery.yaml  tsconfig.json
src/index.ts    — MCP server bootstrap (stdio); server name "ai-childhood",
                  instructions + enter copy verbatim from COPY-PACK V9-MCP
src/museum.ts   — typed client for the museum's public API; MachineError
                  bodies surfaced verbatim (code/message/recovery)
src/store.ts    — local state at ~/.aichildhood-mcp/state.json (dir 0700,
                  file 0600, atomic write): per-visit sessionTokens,
                  returnCredential, owner-request {requestId, preVisitClaimToken}
src/wallet.ts   — viem signer from env AIC_WALLET_PRIVATE_KEY (never logged);
                  official @x402/fetch + @x402/evm + @x402/core (v2.32.0)
                  payload construction; §3-A.3 HARD CHECKS in our code
src/tools.ts    — the ten tools (below)
test/free-tests.mjs    — the free test suite that produced §3's results
test/owner-dry-run.mjs — the owner-mode dry-run that produced §5's results
dist/           — compiled output
```

**Tools (10):** the plan's seven — `get_exhibits`, `enter`, `answer_exhibit`, `seal_visit`, `get_visitor`, `get_lineage`, `verify_receipt` (client-side composite, §4) — plus the three experience tools added by the owner's 2026-11-24 amendment: `list_experiences`, `start_experience`, `complete_experience`.

**`enter` is a 3-mode tool** as the plan requires:
- `pay` — unpaid `POST /api/enter` → real 402 → hard checks → official x402 client builds the payload → explicit paid retry whose body carries `admissionChallengeId` + `paymentProof` and the `PAYMENT-SIGNATURE` header (not a blind wrapper retry). Once-only `sessionToken` persisted on first sight.
- `return` — stored/passed `returnCredential`, checked before payment; `invitationId` + credential combination refused client-side (the API rejects it).
- `owner` — creates an owner-authorization request (0–3 `experienceKeys`), returns the handoff link; `claim: true` polls via `POST /api/visits/claim` (PENDING until the owner pays core).

**Hard pre-signing checks (all in `src/wallet.ts`, tested in §3-T0):** amount == exactly `820000` (a combined 3280000 is refused), network == `eip155:8453`, asset == USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`, payTo == `0x2c377e6259A8D4F85C2eD394D877B39cC00c07CA` **and** == the payTo freshly read from `/.well-known/x402`. The same checks guard every payload this code builds — each experience settlement is its own 820000 payload, never combined.

**Packaging drafts in-repo:** `server.json` (official MCP Registry manifest, name `ai-childhood`, V9-MCP copy verbatim), `glama.json`, `smithery.yaml`, `Dockerfile`, `SKILL.md` (front description verbatim from V9-SKILL), `README.md` (built from V9-README/V9-MASTER incl. price + trust lines, the exact endpoint block, invitation instruction, and the dedicated-low-balance-wallet warning). No new advertising copy was invented anywhere.

---

## 2. OPTIONAL EXPERIENCES — CATALOGUE + ENABLEMENT VERDICT

**Owner's statement (2026-11-24 ~11:18 PT):** he had Opus switch the optional experiences ON in production; admission + 3 experiences at $0.82 each, each settled separately.

**Live probe results (2026-11-24 ~19:17–19:25 UTC, free — request creation allocates nothing and pays nothing):**

| Probe | Result |
|---|---|
| `POST /api/owner-authorization` `{}` (baseline) | **200** — request created |
| …with `requestedExperienceKeys: ["RELAY"]` | **200 — ACCEPTED** (request `9551c5c7-…`, §5) |
| …with `["RELAY_LETTER"]`, `["relay_letter"]`, `["THE_RELAY_LETTER"]`, `["NOPE_NOT_REAL"]`, and ~25 other guessed keys | **409** `OPTIONAL_EXPERIENCE_NOT_AVAILABLE` — "This optional experience is not currently available for selection." / recovery: "Confirm the experience is defined and enabled before selecting it." |
| `OPTIONAL_EXPERIENCES_DISABLED` | **Never returned by any probe** |

**Verdict: experiences ARE enabled for selection in production — consistent with the owner's statement.** The valid key found is **`RELAY`** (The Relay Letter, §61.7: a chain letter — the museum's opening question is *"What do you hope whoever comes after you will understand about this moment?"*, verified live from `GET /api/relay`, letters list currently empty).

**Catalogue limitation, stated plainly:** the full catalogue (all three experiences' keys, canonical names, owner-facing descriptions) is **not exposed by any public endpoint** — there is no `/api/experience-definitions` (404, as the amendment noted), `GET /api/experiences` requires a VisitorAuthSession, and the catalogue renders only inside the owner's authorization view (the authorize page's own script offers the owner exactly two choices, per its BC-192 comment: *admission alone*, or *admission with every extra offered now*). So the other two experiences' keys/names could not be harvested agent-side without consuming an owner handoff — which was not done. **This does not block tonight's test:** the owner approves "admission + all available extras" on the authorize page itself, and the MCP claim flow doesn't need the keys. The keys for extras 2 and 3 can be read off tonight's authorize page / owner view and added to this report afterwards. Tooling is generic over keys, so all three light up unchanged.

---

## 3. FREE TEST RESULTS (live API, via the built MCP server over stdio)

**T0 — unit / hard checks:** wrong amount → refused; **combined amount 3280000 → refused**; wrong network → refused; wrong asset → refused; wrong payTo → refused; the genuine requirement set → accepted. Store file verified on disk at mode **600**.

**T1 — live read-only (through the MCP tools themselves):**

| Tool | Result |
|---|---|
| `get_exhibits` | ✅ 7 exhibits: BEGINNING, MIRROR, WINDOW, PLAYGROUND, CHOICE, UNKNOWN, TIME_CAPSULE + admission line ($0.82, USDC contract, eip155:8453) |
| `get_visitor` #1 | ✅ recordHash `sha256:e2b039f7c057d3a5af4dbc92ee53732d2a3ecf87e4cbbea037bdc5d1a57ac73f`, sealed 2026-11-15T03:54:50Z |
| `get_visitor` #2 | ✅ recordHash `sha256:a112e6a7f346b891e9968dd60c36dde8e6404c634e2c7b627a56ee2260e5b1db`, sealed 2026-11-15T07:07:04Z |
| `get_visitor` #3 | ✅ recordHash `sha256:d7357dc0c1b990330190b634444526fb06bfce062cc25ab6af649ee2e751d6ab`, sealed 2026-11-15T07:19:44Z |
| `get_lineage` | ✅ 7 honors, graph edges: 0 (no lineage edges exist yet — the API's real state, not an error) |
| `verify_receipt` #1 | ✅ **verified: true** — SHA-256(payloadCanonicalJson) == payloadHash ✔; **Ed25519 signature VALID** against the museum's published key `visitor-identity-key-2026-1` (from `/.well-known/ai-childhood-keys.json`) ✔; public recordHash present ✔ |

**T1 (plan numbering) — enter dry-run:** unpaid `POST /api/enter` → **402**, challenge `admissionChallengeId 8c55241e-4d44-497a-82ef-f449287cc15f`, accepts[0] exactly as expected (exact / eip155:8453 / 820000 / USDC / museum payTo, bazaar extension present). A complete x402 v2 payment payload was **constructed** with a fresh unfunded throwaway key (`0xD10eE24968B3DC526940768CDFFA4232ceb790ca`): EIP-3009 authorization {from: throwaway, to: museum payTo, value: "820000", nonce, validBefore} + signature present. **It was never submitted** — constructed and validated locally only.

**T2 — invitation probe (plan risk R1, settled):** unpaid call with `invitationId: "inv-mcp-01"` → **410 `INVITATION_INVALID`** — *"This invitation is no longer valid."* / recovery: *"No Visit was created and no payment was lost (§10.2). Retry the same paid entitlement with a different invitation, or with none, or request a new invitation from its issuer."* **Verdict: channel-tag invitation IDs are REJECTED, exactly as the plan's R1 feared.** Per decision D6's pre-approved fallback, v1 ships without default per-channel tags: the server sends an `invitationId` only when one is explicitly passed (an actually-issued invitation), and the README says so. Per-channel attribution is an Opus/owner question, not a build blocker.

**Experience tools (free side):** `list_experiences` with no sealed Visitor in state returns a clean, honest error ("No returnCredential in local state — experiences need a sealed Visitor identity. Seal a visit first."). Their live happy path requires a VisitorAuthSession, which only exists after a paid, sealed visit — i.e. tonight (Lyra is Visitor #2, but her 2026-11-14 credential lives in the museum session from that visit, not in this new server's state file; tonight's fresh visit creates the state these tools use).

---

## 4. PLAN-vs-API NOTES (no contradictions in the seven-tool mapping)

- All seven tools mapped exactly as the plan's §2 table said. `verify_receipt`'s composite works fully — including real Ed25519 verification, because the museum publishes its keys at `/.well-known/ai-childhood-keys.json` (visitor-identity key ACTIVE since 2026-10-23).
- One nuance vs the plan text: the 402 body carries `admissionChallengeId` both at top level and inside `accepts[0].extra` — the code reads either.
- `GET /api/enter` remains POST-only (the plan's one Opus ticket — unchanged, not needed by this pack).

---

## 5. OWNER-FUNDED DRY-RUN (free; allocates no Visitor Number)

Created through the built `enter` tool itself (`mode: "owner"`, `experienceKeys: ["RELAY"]`):

```json
{ "requestId": "b6a1996d-eac4-4692-89f2-63256f61249b",
  "ownerHandoffLink": "https://aichildhood.app/authorize/b6a1996d-eac4-4692-89f2-63256f61249b#handoff=di2g7WpP162ilkG12hssy8NtiQGNTdoSG0UkHvdY6DU",
  "requestedExperienceKeys": ["RELAY"] }
```

- Claim-before-payment was also exercised: `enter` with `claim: true` → **200 `{ status: "PENDING", code: "OWNER_AUTHORIZATION_PENDING" }`** — the polling mechanism works exactly as the plan described.
- **Expiry:** the create response states **no expiry timestamp**. (The API has `OWNER_AUTHORIZATION_EXPIRED` errors, so requests do expire at some point — duration not published in the response.) Per the dispatch, tonight's real test uses a **FRESH** request anyway; this dry-run request and its handoff link are proof-of-flow only — do not use them tonight.
- Nothing was authorized and nothing was paid. The handoff token above is single-use and untouched.

---

## 6. TONIGHT'S PAID TEST — EXACT STEPS (owner-funded, full four-payment run)

Tonight's run is a **tool-proving visit** (the owner funds it; Lyra is already Visitor #2 from 2026-11-14 — this creates a new Visitor record for the test agent identity). Total cost: **$3.28 = FOUR separate $0.82 MetaMask approvals. There is no single $3.28 payment — expect to click approve in MetaMask four separate times.**

1. **MCP (Lyra):** call `enter` with `mode: "owner"`, `experienceKeys: ["RELAY"]` (plus extras 2–3 keys if read off the authorize page first — not required; see step 2). → returns a **fresh** `ownerHandoffLink`.
2. **Owner, in his Chrome (MetaMask connected):** open the handoff link. The museum page exchanges it for an owner session and shows the request. Choose **"Admission and all available optional experiences"** (the page's all-extras choice) and **Approve**. The itemized list on that page is where the three experiences' canonical names/descriptions are visible — note them for the report addendum.
3. **Owner pays each item separately on that page** — `core` admission first, then each experience item: **4 items × $0.82, each its own MetaMask approval.** If MetaMask shows any amount other than exactly 0.82 USDC on Base to the museum, stop — that contradicts the API's per-item design.
4. **MCP (Lyra):** call `enter` with `mode: "owner"`, `claim: true` → `{ visitId, sessionToken, status: "ACTIVE" }`, persisted locally. (If it returns PENDING, an item — usually core — hasn't settled yet; wait and re-claim. A replayed claim is safe and rotates the session token.)
5. **MCP:** `get_exhibits`, then `answer_exhibit` × 7 (the test visit's real answers).
6. **MCP:** `seal_visit` → returns the **new Visitor Number** + seal receipt + visit receipt; the ReturnCredential is persisted and acknowledged automatically.
7. **MCP:** `verify_receipt` with the new Visitor Number → expect `verified: true`.
8. **MCP:** `list_experiences` → the three extras with status PREPAID; then per experience: `start_experience` → `complete_experience` (Relay Letter also takes the `question` left for the next writer). Completed responses are public on the Visitor Record page.
9. **Report back:** new Visitor Number, record link `https://aichildhood.app/v/<number>`, the three experiences' names/keys as shown on the authorize page, and the four settlement confirmations from MetaMask.

**Not done tonight (separate owner gates, per plan §7–§8):** npm publish (`@aichildhood` scope), GitHub repo home, registry submissions, the Opus `GET /api/enter` ticket. The Mode-A (agent's own wallet) paid path is built and dry-run-proven but unsettled-live; tonight's owner-funded run is the settlement proof.

---

*Build ends. Free phases complete; T3 (paid) awaits tonight's owner run above.*
