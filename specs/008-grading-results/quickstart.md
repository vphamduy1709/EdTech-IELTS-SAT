# Validation guide for future implementation PRs

Prerequisites: PO-approved spec, Tech Lead-approved plan, H0 interface/URL, H1 migration from Quang, test DB, seeded approved band scale, running backend/frontend. This guide does not implement anything.

1. Run backend lint/build and Vitest coverage: `npm --prefix backend run lint`, `npm --prefix backend run build`, `npm --prefix backend run test:coverage`.
2. Run frontend lint/build and Vitest coverage: `npm --prefix frontend run lint`, `npm --prefix frontend run build`, `npm --prefix frontend run test:coverage`.
3. Run `node scripts/check-traceability.mjs`; after implementation, TC-025/026/028/029/004 test titles have `[FR-*][TC-xxx]` or `[NFR-*][TC-xxx]`, and registry paths point to real tests. Never premark them implemented in this documentation PR.
4. Reading (TC-025): submit known MCQ, TFNG/YNNG, fill and blank answers; verify raw/max and exact configured band. Repeat submit and auto-close race; result stable.
5. Security (TC-026): at before and exactly `deadline + 30s`, inspect raw API-35, API-36 and safe exam responses for keys/correctness aliases; expect none. Just after boundary, API-36 reveals review only to the owner. Also try another Student, Teacher and active Attempt.
6. Writing (TC-028/029): verify all four BR-GRD-04 examples; save incomplete draft, confirm Student sees pending only; publish with four scores, confirm rubric and band; retry key returns same outcome; editing published grade fails.
7. UI: compare `gv-cham` and `hs-ket-qua` against T-013 Design 1 at 1280×720 on Chrome/Edge/Firefox. Quân runs TC-027 Playwright with real APIs. AI UI, if PO activates T-040, is tested with mock responses and disabled service.

Traceability ownership and canonical test definitions: `docs/planning/testing-and-quality.md`, `docs/planning/traceability-matrix.md`, `docs/planning/traceability.json`. Avoid updating implementation status until tests actually exist.
