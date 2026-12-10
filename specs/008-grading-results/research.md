# Research and decision ledger — Cluster C

| Topic | Decision / evidence | Status |
| --- | --- | --- |
| Reading band | Exact `band_scales` for `total_questions`; 40-question Academic default; no linear scaling. Existing `backend/src/modules/grading/band-scale.port.ts` validates coverage. ERD §6/8, BR-GRD-01. | Approved baseline |
| Reading matching | MCQ and TFNG/YNNG exact; blank wrong; gap fill case-insensitive. ERD/system architecture adds NFC, trim, collapsed spaces, apostrophe normalization. BR-GRD-01 labels trim and over-word-limit `[Đề xuất]`. | Open PO reconciliation |
| Writing rounding | Four 0.5-step scores, exact arithmetic; 6.125→6, 6.25→6.5, 6.625→6.5, 6.75→7. BR-GRD-04. FR-GRD-04 wording (".25 lên .5; .75 lên số nguyên") does not explicitly cover .125/.625; FRS open item #7 asks to reconcile with IDP/BC before locking unit tests. | Examples approved; open item #7 pending PO |
| Publication | Draft private, published visible; no edit after. API-34 requires all scores, idempotency key, atomic grade/attempt/audit. BR-GRD-05 still labels missing-score guard `[Đề xuất]`. | Contract approved; PO reconcile label |
| Answer security | API-35 aggregate only; API-36 only when DB now strictly exceeds Assignment deadline + 30s; safe exam DTO never keys. | Approved baseline |
| AI frontend | T-040 calls API-37/38, default off behind proposed `FEATURE_AI_SUGGEST`; manual grading remains usable. Backend AI is Quang/T-039. | Conditional T-026 proposal |
| Planning | Google Doc T-026 modified 2026-12-06: Khánh owns C, tentative 07–13/12. Repo `sprint-plan.md` still has old owners and 18/12. | Awaiting Monday PO meeting |

## Monday decision requests

1. Approve or reject T-026 owner/deadline/handoff schedule and SHOULD activation/cut rules; update repo baseline through planning PR.
2. Confirm the [proposed H0 Reading handoff](contracts/grading-api.md#h0-reading-handoff-proposal-t-030--h2-pending-confirmation) with Khánh and Quang (signature, transaction ownership and error mapping), and confirm the exact student result route with Quang and Vũ. Khánh selected this proposal for the T-030 feature branch; Cluster A confirmation and the result URL remain open.
3. Resolve BR-GRD-01 trim/word-limit proposal against ERD §12; confirm gap-fill normalization for tests.
4. Reconcile BR-GRD-05 proposal label with API-34's four-score publication guard.
5. Confirm short-exam band tables for any non-40-question Reading assignment.
6. Close FRS open item #7 (FR-GRD-04 rounding vs IDP/BC) so TC-028 can be locked to the BR-GRD-04 examples.
7. Confirm T-037 split: NFR-PERF-01 load test and NFR-SEC-03 secret scan stay with Khánh or move to Quân per NFR traceability table.
