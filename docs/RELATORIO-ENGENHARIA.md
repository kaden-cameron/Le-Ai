# E3 ENGINEER REPORT — Lê Pra Mim

Mission package: "E3 Engineer Mission — Lê Pra Mim", status "Approved by Project Owner" (received 2026-12-16)
Round: 1
Build environment: cloud Linux workspace, Node 22, Chrome for Testing 158, Tesseract 5 (por), Poppler, PostgreSQL 16. No Docker daemon, no AI credentials, no Supabase project, outbound web limited to package registries.

## 1. Summary

A working Next.js + TypeScript MVP. The anonymous path works end to end with no paid services: upload a PDF or photo, extract text (with OCR for scans and photos), get a plain-PT-BR analysis that flags risky clauses with official legal links, ask follow-up questions, and nothing is stored. Optional accounts (Supabase) and optional AI (any OpenAI-compatible or Anthropic API) are fully coded. Neither could be run against a real service here: the database access rules were proven on a local PostgreSQL stand-in, and the AI guardrails were proven with a fake model. Biggest gaps: no live AI, no live Supabase, a hand-written legal rule set with limited coverage, and OCR tested only on clean synthetic images.

## 2. Actual deliverables

| Deliverable (from package) | What was produced | Location | State |
|---|---|---|---|
| Project architecture | Architecture doc + diagram | `docs/ARQUITETURA.md` | Done |
| Working responsive website | 6 PT-BR pages, mobile-first CSS | `src/app`, `src/components` | Done |
| Functional upload system | Magic-byte type check, 10 MB / 20 pages, drag-and-drop, PT-BR errors | `src/lib/upload`, `/api/analisar` | Done |
| PDF extraction and OCR | pdf.js text, automatic fallback to Tesseract (por) | `src/lib/extract` | Done |
| AI document analysis | Rule engine (13 rules + 2 missing-info checks) + optional LLM layer with guardrails | `src/lib/analysis`, `src/lib/ai` | Rules: done · LLM: built, not run live |
| Legal-source retrieval and citations | 24-source official seed corpus, keyword retrieval, citation whitelist | `src/lib/legal` | Done (seed, not final dataset) |
| Follow-up chat | Document-grounded chat; rule mode + optional AI mode | `src/lib/chat`, `/api/chat` | Rule mode: done · AI mode: not run live |
| Anonymous and registered workflows | Anonymous: complete. Registered: sign-up/in, save (opt-in original file), saved chat, list, view | `src/app/*` | Anonymous: done · Registered: built, not run live |
| Secure storage and deletion | Private bucket, owner-folder policies, delete one / all / account (cascade) | migration, `/api/conta/excluir` | Built; DB rules tested locally |
| Database schema and access policies | 2 tables + RLS + storage policies | `supabase/migrations/20261216000000_init.sql` | Done |
| Error handling and user feedback | PT-BR messages for bad file, unreadable scan, too many pages, rate limit, network, AI failure (silent fallback + notice) | routes, pages | Done |
| Automated tests | 26 unit/DB tests, 12 browser tests (desktop + phone), axe accessibility scan | `tests/` | Done, all passing |
| Setup and deployment documentation | README, `.env.example`, Dockerfile (untested) | root | Done |
| External services, API requirements, costs | Table + token estimates, no prices invented | `docs/DECISOES.md` | Done |
| Incomplete functionality and known limitations | Sections 5, 6, 9 below | this file | Done |

## 3. Acceptance checklist

| ID | Criterion | Status | Evidence / reason |
|---|---|---|---|
| AC-01 | Works on desktop and mobile | **Met** | Playwright E2E at 1280×900 and Pixel 7 emulation: full flows pass; check for no sideways scroll on every page. Screenshots in `docs/evidencias/`. Not tried on real iOS Safari or real low-end Android devices |
| AC-02 | Interface entirely PT-BR | **Met** | `lang="pt-BR"`; E2E scans visible text of all pages for English UI words. Review of screenshots found the native "Choose File" button, which was replaced with a PT-BR button (tested). Remaining: the browser's own `confirm()` dialog buttons follow the device language |
| AC-03 | Upload rental PDF | **Met** | E2E "analisa contrato de aluguel em PDF…" (desktop + phone); unit test |
| AC-04 | Upload financial agreement | **Met** | Financial PDF unit test; financial **photo** E2E on both viewports |
| AC-05 | Scanned documents via OCR | **Met** | Image-only PDF and PNG photo read by Tesseract in unit + E2E tests. Only clean, synthetic images were tested (see limitations) |
| AC-06 | AI produces understandable summary | **Partial** | A plain-language summary + key facts is produced by the rule engine (tested). The LLM summary path is built and its parsing/guardrails are tested with a fake model, but no real AI ran (no provider/credentials, an owner decision). "Understandable" has not been tested with real users |
| AC-07 | Concerning clauses identified and explained | **Met** | Synthetic rental contract: 7 of 7 planted issues flagged; financial: 5 planted + 2 missing-info. Each has excerpt, explanation, "por que importa" and sources. Coverage is limited to the rules written (see limitations) |
| AC-08 | Legal references have working links | **Partial** | All law/court links (Planalto: Lei 8.245, CDC, Código Civil, Lei 10.192, LC 80; STJ Súmula 335) were opened on 2026-12-16 and their content matched the summaries. The Procon map (sindecnacional.mj.gov.br) could not be fetched from here, and consumidor.gov.br only showed a redirect page. `npm run check:links` is included but could not run (shell has no general internet) |
| AC-09 | Document-specific follow-up questions | **Met** | E2E asks about the guarantee; the answer quotes the document's clause and links Lei 8.245 art. 37. AI chat mode is built but not run live |
| AC-10 | Anonymous analysis without registration | **Met** | All E2E runs are anonymous; Supabase not configured |
| AC-11 | Registered users can save analyses | **Unverified** | Save flow is coded (analysis + opt-in original file + saved chat). DB insert/read as owner passes on local PostgreSQL. Not run against a real Supabase project |
| AC-12 | Users can delete saved information | **Unverified** | Delete one / all / account are coded. Owner deletion and account cascade pass on local PostgreSQL. Storage deletion and the account-deletion API were not run against real Supabase |
| AC-13 | Anonymous uploads removed after processing | **Met** | No DB or storage writes in the anonymous route; OCR temp dir removed in `finally` (asserted empty after unit and E2E runs); stale-dir sweeper tested; the server log had 0 document-content matches |
| AC-14 | AI communicates uncertainty, no unverified violations as fact | **Partial** | Rule output: only "possível problema" / "atenção", fixed uncertainty notes, disclaimer; tested. AI guardrails (citation whitelist, unknown-law filter, overclaim filter, fallback) tested with fake model replies. A real model's behavior is untested, and phrase filters can't catch every phrasing |
| AC-15 | Sensitive documents not accessible to unauthorized users | **Partial** | RLS tested on real PostgreSQL with a Supabase stand-in: other users can't read, update, delete or attach; anon has no access; storage restricted to owner folder; bucket private. Anonymous documents are never stored. Not verified on hosted Supabase; no penetration test |
| AC-16 | Another developer can run it from the instructions | **Partial** | Clean copy, followed README exactly: `npm ci`, build, typecheck, lint, 26 tests, `npm start`, API analysis all succeeded. Supabase and AI setup steps and the Dockerfile were not exercised |

Totals: Met 10 · Partial 5 · Unmet 0 · Unverified 2 (all built by the same agent that tested them; no independent evaluation yet)

## 4. Evidence and assumptions

Evidence: `npm test` → 26/26 (pipeline, OCR, redaction, rules, AI guardrails with fake models, chat, retrieval, rate limit, RLS on PostgreSQL 16). `npm run test:e2e` → 12/12 (desktop + phone: rental PDF + chat, financial photo OCR, scanned PDF OCR, invalid file, info pages, axe WCAG 2 A/AA scan with 0 violations). Clean-copy setup run. `curl` checks: security headers present, 11th upload in a 10-minute window → HTTP 429.

Assumptions (all changeable):
- **Rules before AI.** Assumed a no-cost, no-AI mode is needed because the provider and budget are undecided. The AI layer can only add to rule findings, never remove them.
- **Local Tesseract for OCR.** Free and keeps documents on the server. Requires a container/VM host (D1, D4).
- **CDC 2% late-fee rule applied only to financial contracts**, not rentals, because applying the consumer code to private rentals is debated. The rules state this.
- **Benfeitoria waiver flagged as "Atenção", not a problem**, because STJ Súmula 335 considers it valid.
- **Saved chats store redacted text**, not the original, so chat works later without keeping the file.
- **Email + password login** (no SMS cost).

Technical substitutions: none from the recommended stack. Added `unpdf`, `zod`, Tesseract/Poppler binaries; Playwright and `pg` for tests only.

## 5. Unresolved gaps

- Live AI: needs D2/D3 (provider, model, key, data terms); then run the existing tests plus a manual review of real AI outputs.
- Live Supabase: needs a project; then test AC-11/12/15 end to end (there are no E2E tests for logged-in flows yet).
- Legal coverage: 13 rules and 24 sources are a seed. Common issues are not covered yet: IPTU/condo split, notice periods, eviction, consignado-specific rules, interest-rate reasonableness, rent-to-own and store credit (crediário) specifics.
- OCR on real phone photos (blur, shadows, folds, handwriting) is untested; no image pre-processing (deskew, contrast).
- The Procon map link is unconfirmed.
- Rate limiting is per server instance (D10).

## 6. Unexecuted actions

- No paid service used; nothing signed up for (mission rule).
- Dockerfile not built (no Docker daemon).
- `npm run check:links` not run (no general internet from the shell; links checked manually instead).
- No deployment and no HTTPS setup (hosting is D1).
- No real-user or legal-professional review (not an MVP requirement; recommended).

## 7. Decisions needing owner approval

See `docs/DECISOES.md`: D1 hosting/budget · D2 AI provider · D3 AI data terms · D4 OCR provider · D5 final legal dataset · D6 retention periods · D7 data controller and final privacy text · D8 logo · D9 login method · D10 shared rate limit · D11 legal review.

## 8. Changes made during critical review and retesting

| Found | Change | Retest |
|---|---|---|
| Overclaim filter missed "é ilegal": `\b` doesn't work before accented "é" in JS regex | Rewrote patterns with explicit boundaries + `u` flag | AI guard tests pass |
| Rules missed "LOCATÁRIA" (feminine), so the extraordinary-expenses clause wasn't flagged | Matched both genders | Rental test 7/7 flags |
| Benfeitoria waiver flagged twice, with contradictory advice (valid per STJ vs "may be void") | Generic-waiver rule now skips benfeitoria clauses; test asserts no duplicate | Pass |
| Native file button showed English "Choose File" (found by inspecting screenshots, not by the text test) | Replaced with a PT-BR button, input kept accessible; E2E asserts it | Pass |
| That change made the desktop page scroll sideways (old CSS rule stretched the hidden input) | Fixed CSS specificity | No-sideways-scroll check passes on both viewports |
| Two E2E assertions were themselves wrong (matched the disclaimer text; matched Next's hidden route announcer) | Tightened the assertions | Pass |

## 9. Known limitations and risks

- **Legal accuracy is not demonstrated.** Summaries were checked against official texts, but no lawyer reviewed the rules or explanations. The app says so on every result.
- Regex rules can miss unusual wording or flag false positives; OCR errors make both more likely.
- Redaction is best effort; a misread CPF could pass through to an AI provider.
- Confirmation dialogs use the browser's language.
- Anonymous results live only in the browser tab; reloading loses them (by design, for privacy).
- Privacy page is a draft (D7).

## 10. Recommended next steps

1. Decide D2/D3 (AI provider and data terms), run the existing tests with real keys, and review 10–20 real AI outputs.
2. Create a free Supabase project, run the migration, and add E2E tests for sign-up → save → reload → delete.
3. Decide hosting (D1); build and run the Dockerfile; deploy a staging site with HTTPS.
4. Collect 10–20 real, anonymized contracts and phone photos (with consent) to measure flag accuracy and OCR quality.
5. Have a lawyer or Defensoria partner review the 13 rules and 24 source summaries (D11); expand the corpus (D5).
6. Hand this report and the code to the Evaluator for an independent check.

Do you want to accept this work, revise it, or return it for further clarification?
