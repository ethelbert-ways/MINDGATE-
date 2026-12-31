# MindGate worker and schema recovery operations

## Background worker scheduler

The Vercel Hobby plan is not used for the five-minute worker schedule. GitHub Actions runs
`.github/workflows/mindgate-workers.yml` every five minutes and can also be started manually.

The workflow calls these protected production endpoints in sequence:

- `POST /api/internal/workers/answer-evaluations`
- `POST /api/internal/workers/attempt-reports`

Both calls use an HTTP Bearer token. The workflow does not contain the token.

### Required secrets

Add the following under GitHub repository Settings → Secrets and variables → Actions:

- `CRON_SECRET`: a newly generated, high-entropy secret. Add the exact same value to the Vercel
  production environment as `CRON_SECRET`. Do not commit or share it in chat.

Add these only to the Vercel production environment:

- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

The public Supabase URL and anon key are already configured in Vercel. Redeploy production after
adding or changing Vercel environment variables so the worker functions receive them.

Until GitHub's `CRON_SECRET` is present, the scheduled workflow safely skips both worker calls.
After the secrets are configured, use **Actions → MindGate background workers → Run workflow**
for the first controlled run, then inspect the admin processing monitor. The five-minute schedule
may be delayed by GitHub and is not a real-time guarantee.

## Schema-only recovery export

The manually triggered workflow `.github/workflows/mindgate-schema-recovery.yml` uses
PostgreSQL 17 `pg_dump` to export only the application-owned `public` and `app_private`
schemas. It uses `--schema-only`, so table rows and customer data are not exported. It also
omits ownership and grants so the resulting baseline can be reviewed and adapted safely.

Before running it, add both of these under GitHub repository Settings → Secrets and variables
→ Actions:

- `SUPABASE_DB_URL`: a direct database connection string or Supabase session-mode pooler
  connection string with SSL enabled.
- `SCHEMA_EXPORT_PASSPHRASE`: a strong passphrase that you retain privately. It encrypts the
  schema artifact before upload.

Never put the connection string or passphrase in a workflow file, issue, commit, or chat. The
repository is public, so the workflow uploads only the encrypted artifact.

Run **Actions → MindGate database schema recovery → Run workflow**. Download the
`mindgate-schema-only-encrypted` artifact from the completed run. Artifacts are retained for
seven days. Decrypt it on a trusted computer using OpenSSL:

```sh
read -rsp "Schema export passphrase: " SCHEMA_EXPORT_PASSPHRASE
echo
export SCHEMA_EXPORT_PASSPHRASE
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -pass env:SCHEMA_EXPORT_PASSPHRASE \
  -in mindgate-schema.sql.enc \
  -out mindgate-schema.sql
unset SCHEMA_EXPORT_PASSPHRASE
```

The export is a recovery input, not an approved migration. Review it, compare it against the
existing eleven remote migrations, separate platform-managed objects, and validate a squashed
baseline on a disposable Supabase project. Do not replay it against production and do not run
`supabase db reset` against production.

## Activation order

1. Configure `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `CRON_SECRET` in Vercel.
2. Configure the matching `CRON_SECRET` in GitHub Actions, then redeploy production.
3. Trigger the worker workflow manually once and inspect the responses and admin queue.
4. Configure `SUPABASE_DB_URL` and `SCHEMA_EXPORT_PASSPHRASE` in GitHub and run the schema
   recovery workflow separately.
5. Review and validate the baseline in a disposable project before any production migration changes.
