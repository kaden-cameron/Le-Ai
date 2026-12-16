# Lê Pra Mim — MVP

A mobile-friendly website that helps people in Brazil understand **rental contracts** and **financial agreements** (loans, financing, store credit). Users upload a PDF or a photo and get, in plain Brazilian Portuguese:

- a summary and key facts (rent, term, installments…)
- clauses that deserve attention, labeled **"Possível problema"** or **"Atenção"** (never "confirmed violation")
- links to official Brazilian sources (Planalto, STJ, Defensoria, Procon)
- practical next steps and a follow-up chat about the document

It is **legal information, not legal advice**. No registration is needed; accounts are optional.

> Status: MVP built under the E3 mission "Lê Pra Mim". See `docs/RELATORIO-ENGENHARIA.md` for what is done, what was tested, and what is not.

## Quick start (anonymous analysis only — no accounts, no AI, no paid services)

Requirements:
- Node.js 20+ (tested on 22)
- **Tesseract OCR with Portuguese data** and **Poppler** (`pdftoppm`), for photos and scanned PDFs
  - Ubuntu/Debian: `sudo apt install tesseract-ocr tesseract-ocr-por poppler-utils`
  - macOS: `brew install tesseract tesseract-lang poppler`
  - Windows: install Tesseract (UB Mannheim build, with Portuguese) and Poppler; set `TESSERACT_PATH` / `PDFTOPPM_PATH` in `.env.local`

```bash
npm ci
cp .env.example .env.local      # defaults work: AI_PROVIDER=none, Supabase empty
npm run build && npm start      # http://localhost:3000
# or: npm run dev
```

Try it with the synthetic samples in `tests/fixtures/` (`aluguel.pdf`, `financeiro-foto.png`, `aluguel-escaneado.pdf`).

## Enabling optional accounts (Supabase)

1. Create a Supabase project (the free plan is enough to test; check current plan limits).
2. In the SQL editor, run `supabase/migrations/20261216000000_init.sql`. (Or use the Supabase CLI: `supabase db push`.)
   It creates the tables, **Row Level Security** policies and a **private** storage bucket `documentos`.
3. Auth → Providers: keep Email enabled. For testing you may turn off "Confirm email".
4. Fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and (for account deletion) `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. Rebuild.

## Enabling AI (optional)

The app works without AI, using rule-based checks. To add AI explanations and a smarter chat, set:

```
AI_PROVIDER=openai-compatible   # or anthropic
AI_API_KEY=...
AI_MODEL=...
AI_BASE_URL=...                 # only for openai-compatible providers other than OpenAI
```

The provider is **not chosen** yet (owner decision). Before enabling, read the AI and privacy notes in `docs/DECISOES.md`. Only **redacted** text is sent (CPF, CNPJ, RG, phone, e-mail, CEP and account numbers are masked first).

## Tests

```bash
npm run typecheck
npm test                 # unit tests + Row Level Security tests (RLS tests need PostgreSQL binaries; they skip otherwise)
npx playwright install chromium   # once (or set CHROME_PATH to an installed Chrome)
npm run test:e2e         # browser tests at desktop and phone sizes (builds must exist: npm run build)
npm run check:links      # checks every legal-source URL (needs internet)
npm run fixtures         # regenerates synthetic test documents
```

## Deploy

The server needs the OCR binaries, so use a host that runs a **container or a VM** (e.g. a Docker host, Render, Fly.io, Railway, a VPS). A `Dockerfile` is included **but was not built or tested** (no Docker daemon in the build environment). Plain serverless hosting (e.g. Vercel functions) does not include Tesseract; see `docs/DECISOES.md` for options. Always serve over **HTTPS**. Hosting and budget are owner decisions.

## Project map

```
src/app/                 pages (PT-BR) and API routes (/api/analisar, /api/chat, /api/conta/excluir)
src/components/          AnalysisView, Chat, Header
src/lib/upload           upload validation (real file type by magic bytes, size)
src/lib/extract          PDF text extraction + OCR (temp files always deleted)
src/lib/analysis         doc-type detection, redaction, rule checks, key facts, analysis orchestration
src/lib/ai               replaceable LLM provider + guardrails (citation whitelist, overclaim filter)
src/lib/legal            seed corpus of official sources + keyword retrieval
src/lib/chat             document-grounded follow-up answers
supabase/migrations      schema + RLS + private storage bucket
tests/                   unit, db (RLS on real PostgreSQL), e2e (Playwright), fixtures (synthetic)
docs/                    architecture, decisions for the owner, engineering report
```
