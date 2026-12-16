# Decisions for the Project Owner, external services, and costs

Nothing below has been bought, signed up for, or configured. Every item is a placeholder or a default until you approve it.

## Decisions requiring owner approval

| # | Decision | Options | Current placeholder |
|---|---|---|---|
| D1 | Hosting provider and budget | Container host / VPS (needed for Tesseract) · serverless + external OCR API · serverless + in-browser OCR (tesseract.js) | None. Runs locally; untested Dockerfile included |
| D2 | AI provider and model | Any OpenAI-compatible API, Anthropic, or a self-hosted model (e.g. Ollama) | `AI_PROVIDER=none` (rules only) |
| D3 | AI data terms | Choose only a provider whose contract says no training on API data and states its retention period | n/a until D2 |
| D4 | OCR provider | Keep local Tesseract (free) or a paid cloud OCR (better on poor photos, but sends documents to a third party) | Local Tesseract |
| D5 | Final legal-source dataset | Expand the 24-source seed; who curates and how often it's reviewed | Seed corpus in `src/lib/legal/sources.ts`, checked 2026-12-16 |
| D6 | Retention periods | e.g. delete saved data after N months of inactivity; log retention | Anonymous: no retention (processed in memory, temp files removed immediately; stale-dir sweeper at 10 min). Registered: kept until the user deletes it |
| D7 | Data controller identity, contact (encarregado/DPO), and final privacy policy text | Needs a responsible person/organization | Draft `/privacidade` page with a visible "MVP" notice |
| D8 | Logo and visual identity | — | Text wordmark "Lê Pra Mim", neutral green palette |
| D9 | Account login method | Email + password (current) · magic link · phone/SMS (costs money) | Email + password |
| D10 | Shared rate limiting for multiple servers | Redis (e.g. Upstash) or a Postgres table | In-memory, per instance |
| D11 | Legal review | Not an MVP requirement; recommended before public launch, at least for the rule texts | None |

## External services and API requirements

| Service | Required? | What it needs | Cost notes |
|---|---|---|---|
| Tesseract OCR + Portuguese data, Poppler | **Yes** for photos and scanned PDFs | System packages on the server | Free (open source) |
| Supabase (Postgres, Auth, Storage) | Only for optional accounts | Project URL, anon key, service-role key (server only) | Has a free plan; paid plans exist. Check current limits and prices before launch |
| LLM API | Optional | API key, model name, base URL | Paid per token. This app sends at most ~24,000 characters of redacted text per analysis (≈6–8k input tokens) plus up to 1,800 output tokens; each chat question sends ≤3 excerpts + ≤3 sources + last 6 messages (up to 700 output tokens). Multiply by expected usage and the chosen model's price |
| Hosting | Yes, for public use | HTTPS, Node 20+, OCR binaries | Owner decision (D1) |
| Email delivery for sign-up confirmation | Only with accounts | Supabase's built-in email is rate-limited; production needs SMTP | May cost money; owner decision |

No paid service was used to build or test this MVP.

## LGPD notes (not legal advice; for the owner's lawyer or DPO)

- Data minimization: anonymous flow stores nothing, and saving originals is a separate, unticked-by-default choice.
- Redaction is best effort. OCR errors can let a CPF through, so the AI provider choice (D3) still matters.
- Users can delete one analysis, all analyses, or the whole account (with cascade).
- Still missing: controller identity and contact (D7), a records-of-processing document, an international transfer assessment if the AI or hosting is outside Brazil, and a breach response plan.
