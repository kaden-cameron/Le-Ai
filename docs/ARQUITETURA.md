# Architecture

```
Browser (Next.js pages, PT-BR)
  │  PDF/photo (multipart)                     question + redacted text
  ▼                                            ▼
/api/analisar ──► validate ──► extract ──► analyze        /api/chat ──► answerQuestion
  (rate-limited)   magic bytes   PDF text      redact          (rate-limited, stateless)
                   10 MB         or OCR        doc type
                                 (Tesseract,   rules + key facts
                                 temp dir      [optional] LLM + guardrails
                                 deleted)      retrieval over seed corpus
  ◄── { analysis, redacted text }  (nothing stored server-side)

Optional, logged-in only (browser ↔ Supabase directly, enforced by RLS):
  analyses, chat_messages tables  ·  private bucket "documentos/<user_id>/..."
  /api/conta/excluir (service role) → deletes files + auth user (cascade)
```

## Key choices

| Area | Choice | Why |
|---|---|---|
| Frontend | Next.js 15 (App Router) + TypeScript, plain CSS | As recommended; no UI framework keeps pages light for low-end phones |
| Analysis core | **Deterministic rules first**, LLM optional | Works with zero paid services; rules give predictable, testable output with fixed, verified citations |
| LLM | Provider interface (`none`, `openai-compatible`, `anthropic`) | Replaceable, as the mission asks; provider/credentials are owner decisions |
| Guardrails | Citations whitelisted to supplied source IDs; points with unknown law numbers or certainty language ("é ilegal", "você vai ganhar") are discarded; on any AI failure fall back to rules | Mission: no fabricated citations, no unverified violations presented as fact |
| RAG | Keyword retrieval over a curated seed corpus (24 official sources) | Final dataset is an owner decision; keyword search is enough for 24 entries. Swap for pgvector embeddings when the dataset grows |
| OCR | Local Tesseract (`por`) + Poppler | Free/open source, no document leaves the server for OCR. Trade-off: needs a host that can install system packages |
| PDF text | `unpdf` (pdf.js) | Pure JS; falls back to OCR when a PDF has little or no text |
| Privacy | Anonymous: in-memory only, no DB/storage, temp dir deleted in `finally`, stale-dir sweeper; registered: RLS + private bucket; PII redaction before AI and before saving | Mission §6 |
| Security | Magic-byte validation, size/page limits, rate limiting, CSP/HSTS/nosniff/no-referrer headers, no document content in logs | Mission §4 |

## Data stored (registered users only)

- `analyses`: title, doc type, analysis JSON, **redacted** text (so saved chats keep working), optional storage path
- `chat_messages`: questions and answers for a saved analysis
- `storage.objects` in private bucket `documentos`: original file, **only if the user ticks the box**

All rows cascade-delete with the user account.
