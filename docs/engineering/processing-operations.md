# MindGate processing operations

## Admin monitor

The administrator-only processing monitor is available at `/admin/processing`. Access is checked server-side through the `is_mindgate_admin()` database function. The page displays aggregate attempt/evaluation/job states and the latest 50 background jobs. It deliberately omits answer text, report content, email addresses, and job payloads.

## Manual retry

An administrator may retry a job only when its status is `dead` or `retry_wait`. The database function `admin_retry_background_job(uuid)` performs the transition atomically, resets the retry counter, clears stale lock/error fields, and writes an audit event. Completed and running jobs cannot be manually retried through this path. The original job and idempotency key are retained.

## Admin provisioning

No administrator role is seeded by migrations. After the intended operator has registered and verified an account, an authorized database operator must grant the `admin` role to that account's auth user UUID. Do not grant a role based only on an email string supplied through an unverified channel. Keep the first admin assignment controlled and auditable.

## Worker operations

Two protected POST worker endpoints exist:

- `/api/internal/workers/answer-evaluations`
- `/api/internal/workers/attempt-reports`

Both require `Authorization: Bearer <CRON_SECRET>`. The answer evaluator additionally requires `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. The report composer requires `SUPABASE_SERVICE_ROLE_KEY`, but does not make a second AI call.

These endpoints are not automatically scheduled yet. Do not describe assessment processing as automatic until a trusted scheduler has been configured and verified. The report worker now respects the configured maximum retry count and marks an attempt `evaluation_failed` when report processing reaches terminal failure.

## Required production environment

Set secrets directly in the Vercel project environment settings; never put them in source control or chat:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- `CRON_SECRET`

Use a strong random value for `CRON_SECRET`. Configure the worker scheduler only after the environment variables are present. Keep service-role credentials server-side only.
