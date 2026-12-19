# Lê AÍ

**Entenda seus direitos. Proteja seu lar.** — Team K-MAP

A free, mobile-first web app in Brazilian Portuguese for residents of Perus (São Paulo). You photograph a contract, bill or notice, and Lê AÍ explains it in plain language: which passages deserve a careful look, what they could cost you, which official sources apply, and where to get free help (Procon-SP, Defensoria Pública, ANEEL…).

It gives **legal orientation, not legal advice**. The full product specification is in [`SPEC.md`](SPEC.md).

## How it works: the "AI sandwich"

1. **Pass 1 (Gemini, extraction only):** reads the photo and returns only facts that are visibly printed (type of document, CNPJ, interest rate, fees, penalties, verbatim quotes). Code then checks every field, including the CNPJ check digits and that each quote really appears in the document.
2. **Middle (deterministic code, no AI):** looks up the company on BrasilAPI (Receita Federal), the Banco Central average card interest rate, the curated legal sources, and consumer-complaint data. It then does the money math and computes a 0–100 attention score.
3. **Pass 2 (Gemini, plain Portuguese only):** rewrites the verified result for a 6th-grade reading level. A guard checks every field and replaces it with pre-written verified text if it uses verdict language, invents numbers, cites a source that isn't on the list, or adds an unofficial phone number or link.

If Gemini is unavailable, the whole pipeline still works with the pre-written texts.

## Guardrails (from SPEC.md)

- A disclaimer must be accepted before use, and a legal footer stays on every result screen.
- Never a verdict: clauses are labelled **"Vale revisar com atenção"** or **"Ponto de atenção"**, never "ilegal", "nulo" or "abusivo".
- Three separate source groups: legislation, official guidance, and consumer complaints. Complaint data always carries the required disclaimer.
- No microphone or speech input. The explanation can be read aloud with the browser's built-in voice.
- **Ephemeral privacy:** images are processed in memory only. Nothing is written to disk, logs or any database.
- $0 to run: Vercel Hobby, Google AI Studio free tier, free public Brazilian APIs, and bundled JSON data.

## Status

| Phase (SPEC §9) | State |
|---|---|
| 1. Dependencie s, theme, types | Done |
| 2. Legal data and deterministic modules | Done |
| 3. Gemini passes and `/api/analyze-document` | Done, verified live with Gemini |
| 4. User interface | Not started (the home page is a placeholder) |
| 5. Final verification | Not started |

## Legal validation status

**The legal library is not yet professionally validated.** It is a prototype for orientation, not legal advice.

What has been done (19/12/2026):
- Every law cited from Planalto (CDC, Código Civil, Lei do Inquilinato, Lei 9.610/1998, Lei 14.300/2022, Tarifa Social / Lei 15.235/2025) was checked against the official compiled text, including recent amendments.
- ANEEL (REN 1.000/2021, art. 359) and Banco Central (Res. CMN 4.549/2017) rules were checked by a team member on the official sites, which block automated tools. Each source shows how it was verified in the app ("texto oficial" or "em cópia").
- Complaint figures are unaltered official extracts (Banco Central ranking, Q3 2026; Senacon Sindec ranking, 2025).
- Pending change: the Código Civil reform (PL 4/2025) is still in the Senate and may change cited articles.

What still has to happen before any public use (estimated **2–3 weeks**):
1. Review of all rules, summaries and applicability notes by a licensed legal professional (e.g. a law school clinic or the Defensoria Pública).
2. A fixed re-check schedule for laws that change often (ANEEL, Banco Central).
3. Field testing of the explanations with residents of Perus.

The status lives in `src/data/legal_rules.json` (`validation`) and is shown on every result and in the Privacy tab, so it can be updated in one place once the review is done.

## Getting started

Requirements: Node.js 20.9 or newer (developed on Node 24).

```bash
npm ci
cp .env.example .env.local   # then add your free Gemini key
npm run dev                  # http://localhost:3000
```

`.env.local`:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Free key from [Google AI Studio](https://aistudio.google.com/apikey). Without it, the app runs in demo mode with the pre-written texts. |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. `gemini-2.5-flash` is closed to new API keys. |
| `NEXT_PUBLIC_USE_MOCK` | `true` forces demo mode (no Gemini calls). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Optional [Clerk](https://dashboard.clerk.com) accounts. Without both, the app runs signed-out only (no auth UI, no BYOK). Temporary dev keys without an account: `npx clerk@latest init --accountless`. |
| `BYOK_ENCRYPTION_KEY` | 32 random bytes in base64 that encrypt users' own Gemini keys. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Changing it makes saved keys unreadable (users must save them again). |

### Optional accounts and bring-your-own Gemini key

Signing in is optional; signed-out residents keep the whole app. A signed-in user can save their own Gemini API key (Privacy tab, or "Minha chave Gemini" in the account menu) so their analyses do not spend the shared daily quota.

- The key is checked with Google (a model-list call that spends no generation quota), encrypted with AES-256-GCM using `BYOK_ENCRYPTION_KEY`, and stored only in the user's Clerk `privateMetadata`. It is never stored in the browser, and `/api/byok` only ever returns a masked form (`AIza…1234`).
- `/api/analyze-document` and `/api/speak` decrypt it in memory for the request and use it for every Gemini call. The response carries `meta.keySource: "user" | "server"` and the result screen shows "Usando sua chave".
- If the user's key is over quota or rejected, the API returns `user_key_quota_exceeded` / `user_key_invalid` (or a notice when only Pass 2 failed). It never silently falls back to the shared server key. Only a Clerk outage during the key lookup falls back to the server key, so the public app never breaks.
- Documents and analyses are never linked to the account.

Try the API with one of the anonymized demo samples (`demo_music_contract`, `demo_store_card`, `demo_energy_solar`):

```bash
curl -X POST http://localhost:3000/api/analyze-document \
  -H "content-type: application/json" \
  -d '{"demoSampleId":"demo_store_card"}'
```

or upload a photo as `multipart/form-data` in the field `image` (JPEG, PNG, WEBP or HEIC, max 4 MB).

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run lint
npm test            # Vitest: data integrity, risk engine, sources, guardrails, Gemini guard, API route
npm run build
```

## Project map

```
src/app/api/analyze-document/   the analysis endpoint (Pass 1 → deterministic middle → Pass 2)
src/app/api/byok/               signed-in user's own Gemini key (status / save / test / delete)
src/lib/byok.ts, byokCrypto.ts  key storage in Clerk privateMetadata, AES-256-GCM, per-request key choice
src/proxy.ts                    optional Clerk session (no-op without Clerk keys; protects no route)
src/lib/gemini.ts               the two Gemini passes, prompts, schemas, output sanitizer
src/lib/plainOrientation.ts     guard for Pass 2 + pre-written verified explanations
src/lib/riskEngine.ts           financial math and the 0–100 attention score
src/lib/sourceMatcher.ts        legal sources and consumer-complaint matching
src/lib/externalApis.ts         BrasilAPI (CNPJ) and Banco Central (SGS 25477) with caches and fallbacks
src/data/                       legal rules, complaints snapshot, case studies, local resources, demo samples
src/types/analysis.ts           shared types and pt-BR labels
tests/                          Vitest suites
```

The previous prototype ("Lê Pra Mim": Supabase accounts, server-side OCR) is kept on the `legacy/le-pra-mim` branch. It was replaced because it stored documents and wrote OCR files to disk, which SPEC.md forbids.
