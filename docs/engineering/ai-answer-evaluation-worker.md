# MindGate AI answer evaluation worker

## Implemented foundation
- Versioned answer-evaluation contract: `answer-eval-1.0`.
- Atomic, filtered job claiming for answer-evaluation jobs only; report jobs are not consumed prematurely.
- Server-only Supabase service-role client.
- Gemini provider adapter with strict JSON parsing and exact-substring evidence checks.
- Worker endpoint protected by `CRON_SECRET`.
- Per-answer evaluation rows with version, provider, model, run number, status and result.
- Bounded retries for transient provider failures; permanent failures are marked dead.
- No PII is sent to the model. The request includes only the submitted answer, question, and dimension rubric.

## Required Vercel environment variables
Set these as encrypted/sensitive variables for Production (and Preview when testing):
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase project service-role secret; never expose in a NEXT_PUBLIC variable.
- `GEMINI_API_KEY` — Google AI Studio API key.
- `CRON_SECRET` — long random secret used as the bearer token for the worker endpoint.
- Optional: `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).

The current Vercel project inspection found only the two public Supabase variables. The worker therefore fails closed with HTTP 503 until the three required secrets are configured. No secrets are committed or embedded in source.

## Endpoint
POST `/api/internal/workers/answer-evaluations`
Header: `Authorization: Bearer <CRON_SECRET>`

This endpoint is not scheduled until credentials are configured. The next implementation step is combined report generation and a user-facing evaluation result view.
