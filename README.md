# Lê AÍ

**Entenda seus direitos. Proteja seu lar.** — Team K-MAP

A free, mobile-first web app for residents of Perus (São Paulo), in Brazilian Portuguese with a full English mode. You photograph a contract, bill or notice, and Lê AÍ explains it in plain language: which passages deserve a careful look, what they could cost you, which official sources apply, and where to get free help (Procon-SP, Defensoria Pública, ANEEL…).

It gives **legal orientation, not legal advice**. The full product specification is in [`SPEC.md`](SPEC.md).

Live: [leai-tau.vercel.app](https://leai-tau.vercel.app)

## The problem: when you can't read a contract, your home is at risk

- **Rental agreements:** Unfair clauses and fees in the lease
- **Electricity disputes:** Bills and accusations you can't check
- **Water shut-offs:** Service cut before you know your options
- **Credit agreements:** Interest and charges in the fine print

### Interview highlights

> “Culture makes [Perus] my home and not a house.”  
> — Nine, a 26-year-old events technician and musician, born and raised in Perus.

- **Two-year music contract:** A R$ 20,000 clause — he could pay his agent personally.
- **A lawyer was essential:** Only legal help let him understand it and get out.
- **Electricity accusations:** He had to contest claims from the utility.
- **Charged twice in a blackout:** Billed twice for public transport.

### Who benefits

*Protecting rights keeps homes and communities strong.* A resident who knows their rights is better placed to keep their home.

- Renters
- Musicians and creatives
- Consumers
- Low-income households
- Older residents
- People in utility disputes

## How it works: the "AI sandwich"

1. **Pass 1 (Gemini, extraction only):** reads the photo and returns only facts that are visibly printed (type of document, CNPJ, interest rate, fees, penalties, verbatim quotes). Code then checks every field, including the CNPJ check digits and that each quote really appears in the document.
2. **Middle (deterministic code, no AI):** looks up the company on BrasilAPI (Receita Federal), the Banco Central average card interest rate, the curated legal sources, and consumer-complaint data. It then does the money math and computes a 0–100 attention score.
3. **Pass 2 (Gemini, plain language only):** rewrites the verified result for a 6th-grade reading level, in Portuguese or English. A guard checks every field and replaces it with pre-written verified text if it uses verdict language, invents numbers, cites a source that isn't on the list, or adds an unofficial phone number or link.

If Pass 2 fails, the result is built from the pre-written verified texts instead.

## Using the app

To upload or analyze anything, including the built-in examples, a user must:

1. **Sign in** (Clerk).
2. **Save their own Gemini API key** (free from [Google AI Studio](https://aistudio.google.com/apikey)).

Until both are done, the home screen shows a sign-in prompt or the key form instead of the camera and gallery buttons, and the examples and test library are disabled. The API enforces the same rule, so the shared server key is never used for document analysis.

The app has three tabs:

- **Analisar / Analyze:** take a photo or pick one from the gallery (compressed on the phone before upload), try one of three anonymized examples, or open the 100-document test library. Results show the attention score with its breakdown, each clause to review, the money math, the sources, next steps, a copyable case summary for Procon / Defensoria, and a read-aloud summary.
- **Comunidade / Community:** anonymized case studies, discussion threads (new comments are stored only in this browser) and local help resources.
- **Privacidade / Privacy:** how data is handled, the sources and their verification status, the Gemini key panel, and a button to erase local data.

## Guardrails (from SPEC.md)

- A disclaimer must be accepted before use, and a legal footer stays on every result screen.
- Never a verdict: clauses are labelled **"Vale revisar com atenção"** or **"Ponto de atenção"**, never "ilegal", "nulo" or "abusivo".
- Three separate source groups: legislation, official guidance, and consumer complaints. Complaint data always carries the required disclaimer.
- No microphone or speech input. The summary can be read aloud with a natural Gemini voice (`/api/speak`), falling back to the device's built-in voice.
- **Ephemeral privacy:** images are processed in memory only. Nothing is written to disk, logs or any database, and documents and analyses are never linked to the account.
- $0 to run: Vercel Hobby, Clerk free tier, each user's own Google AI Studio free-tier key, free public Brazilian APIs, and bundled JSON data.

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
cp .env.example .env.local   # then fill in the Clerk keys and BYOK_ENCRYPTION_KEY
npm run dev                  # http://localhost:3000
```

`.env.local`:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | **Required.** [Clerk](https://dashboard.clerk.com) accounts. Without both, sign-in is unavailable and document analysis is locked. Temporary dev keys without an account: `npx clerk@latest init --accountless`. |
| `BYOK_ENCRYPTION_KEY` | **Required.** 32 random bytes in base64 that encrypt users' Gemini keys. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Changing it makes saved keys unreadable (users must save them again). |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. `gemini-2.5-flash` is closed to new API keys. |
| `NEXT_PUBLIC_USE_MOCK` | `true` skips all Gemini calls and uses the pre-written demo results (sign-in and a saved key are still required). |
| `GEMINI_API_KEY` | Optional. Not used for document analysis. Only `/api/speak` falls back to it when the user has no saved key. |

The same variables must be set in the Vercel project for production.

### Accounts and the user's own Gemini key

A signed-in user saves their key on the home screen, in the Privacy tab, or under "Minha chave Gemini" in the account menu.

- The key is checked with Google (a model-list call that spends no generation quota), encrypted with AES-256-GCM using `BYOK_ENCRYPTION_KEY`, and stored only in the user's Clerk `privateMetadata`. It is never stored in the browser, and `/api/byok` only ever returns a masked form (`AIza…1234`).
- `/api/analyze-document` decrypts it in memory for the request and uses it for both Gemini passes. Before reading the upload it returns:
  - `401 sign_in_required` when the user is signed out,
  - `403 user_key_required` when no key is saved,
  - `403 user_key_invalid` when the saved key can no longer be decrypted,
  - `503` when Clerk or `BYOK_ENCRYPTION_KEY` is not configured, or the key lookup fails.
- If the key is over quota or rejected by Google, the API returns `user_key_quota_exceeded` / `user_key_invalid` (or a notice when only Pass 2 failed). It never falls back to a shared key.

### Calling the API

Requests need a signed-in Clerk session cookie, so the easiest way to test is through the app. With a session, you can send one of the anonymized demo samples (`demo_music_contract`, `demo_store_card`, `demo_energy_solar`):

```bash
curl -X POST http://localhost:3000/api/analyze-document \
  -H "content-type: application/json" \
  -H "cookie: __session=<your Clerk session token>" \
  -d '{"demoSampleId":"demo_store_card","lang":"pt"}'
```

or upload a photo as `multipart/form-data` in the field `image` (JPEG, PNG, WEBP or HEIC, max 4 MB), with an optional `lang` field (`pt` or `en`). Requests are rate-limited to 10 per minute per client.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run lint
npm test            # Vitest: data integrity, risk engine, sources, guardrails, Gemini guard, API routes, BYOK, 100-document library
npm run build
```

## Deployment

The app is deployed on Vercel (project `le_ai`, production alias [leai-tau.vercel.app](https://leai-tau.vercel.app)). To ship a new production build from a linked checkout:

```bash
npx vercel --prod
```

## Team & role division

Four roles, one working app (**Team K-MAP**):

- **Frontend — Kaden Cameron**
  - Camera and upload button, loading screen, results page
  - Risk badge, “what to do next” card, “Listen to summary” button
  - Owns how the app looks and feels on a phone
- **AI — Paulo Santos**
  - Prompt that reads a photo and pulls out the clauses in the agreed format
  - Prompt that explains the results in plain Portuguese, using only the checked facts and citing sources
  - Tests on lots of photos (blurry, crooked, low light, etc.)
- **Data and laws — Maya Venkatraman**
  - Turn the Consumidor.gov.br complaints file into a searchable database
  - Collect the key CDC, ANEEL, renter, Procon, and Defensoria texts the AI cites
  - Write the rule list that decides what counts as a “red flag”
- **Backend & demo — Alex Adams**
  - Builds backend route: photo → Gemini → checks → explanation
  - Connects BrasilAPI and Banco Central, and codes a risk score from the rule list
  - Takes lead on final demo

## What is planned

- **Text upload:** Support for pasting or uploading text directly, instead of only image uploads.
- **More custom rules:** Additional custom rules for checking contracts and flagging clauses that need a closer look.
- **More contract types:** Expanding support to work with a wider variety of contracts.

## Project map

```
src/app/page.tsx                app shell: disclaimer gate, tabs, capture → loading → result flow
src/app/api/analyze-document/   the analysis endpoint (sign-in + user key check → Pass 1 → deterministic middle → Pass 2)
src/app/api/byok/               signed-in user's own Gemini key (status / save / test / delete)
src/app/api/speak/              natural read-aloud of the verified summary via Gemini TTS
src/components/                 screens (Capture, Loading, Result, Community, Privacy), auth and key panels, UI kit
src/lib/byok.ts, byokCrypto.ts  key storage in Clerk privateMetadata, AES-256-GCM, required-key check
src/proxy.ts                    attaches the Clerk session (no-op without Clerk keys); access is enforced in the API routes
src/lib/gemini.ts               the two Gemini passes, prompts, schemas, output sanitizer
src/lib/plainOrientation.ts     guard for Pass 2 + pre-written verified explanations
src/lib/riskEngine.ts           financial math and the 0–100 attention score
src/lib/sourceMatcher.ts        legal sources and consumer-complaint matching
src/lib/externalApis.ts         BrasilAPI (CNPJ) and Banco Central (SGS 25477) with caches and fallbacks
src/lib/compressImage.ts        on-device photo compression before upload
src/lib/languageStore.ts        PT / EN switch (saved in localStorage)
src/lib/communityStore.ts       community comments stored only in this browser
src/data/                       legal rules, complaints snapshots, case studies, local resources, demo samples, 100 test documents, English content
src/types/analysis.ts           shared types and pt-BR labels
tests/                          Vitest suites
```

The previous prototype ("Lê Pra Mim": Supabase accounts, server-side OCR) is kept on the `legacy/le-pra-mim` branch. It was replaced because it stored documents and wrote OCR files to disk, which SPEC.md forbids.