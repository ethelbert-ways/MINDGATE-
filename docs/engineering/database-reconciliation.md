# Live database reconciliation — 2026-12-31

This document records a read-only inspection of the existing MindGate Supabase project. It is a reconciliation note, not a schema migration.

## Current verified state

- PostgreSQL 17 project is active and healthy.
- 21 tables exist in the public schema.
- Three migration records exist: `20261227055505 core_schema`, `20261227055507 security`, and `20261227064729 app_functions`.
- All 21 public tables have Row Level Security enabled.
- 14 RLS policies exist across 12 tables.
- No application rows were found in the inspected product tables at the time of review.
- Existing `app_private` functions include profile creation on auth signup, updated-at handling, user directory/statistics helpers, email lookup, and account deletion.
- No application Edge Functions currently exist.

## Existing assessment model

- `dimensions` and `dimension_subskills` hold the framework.
- `generated_questions` and `question_generation_logs` support a controlled generated-question pool and generation audit.
- `assessment_attempts` stores attempt status and framework version.
- `assessment_questions` stores five position slots and immutable question/dimension snapshots. Unique constraints enforce one question per dimension per attempt and one question per position.
- `answers` stores draft and submitted response text, one answer per assessment question.
- `evaluations` stores attempt-level evaluation runs and the combined report.
- `dimension_observations` stores dimension-level observations associated with an attempt-level evaluation.
- `evaluation_versions` records evaluation/generation version metadata.

## Gaps against approved decisions

1. **Independent answer evaluation:** There is no dedicated answer-level evaluation table. Add an immutable run-history table linked to `answers`, with status, provider/model, prompt/rubric version, structured result, failure details, usage metadata and current-run marker.
2. **Persistent background jobs:** There is no application job queue table or queue worker. The `pgmq` and `pg_cron` extensions are available but not installed. Select and validate the queue/worker model before enabling it.
3. **Enterprise accommodation:** There are no organisation or membership tables. Keep personal assessments private; future organisation access must be explicit and must not grant default access to a person's personal history.
4. **Source-controlled migration history:** The database records three migrations, but their SQL source files are not currently in this repository. Do not use database reset or assume the new repository can reproduce the existing database. Recover or document the baseline before adopting a fresh-install workflow.

## Security observations

- RLS is enabled everywhere, which is a good baseline.
- Policies currently cover own-read/update access for core user data and public-read access for active dimensions, active subskills, active activities and published FAQs.
- Nine tables have no policies: `admin_roles`, `audit_logs`, `generated_questions`, `question_generation_logs`, `evaluation_versions`, `site_settings`, `contact_messages`, `rate_limit_events` and `product_events`. This is deny-by-default for ordinary API roles; some are appropriately server-only. Public contact submission therefore needs a trusted server endpoint or a narrowly scoped insert policy, not broad table access.
- There are no client insert policies for attempts or answers. Build assessment writes through trusted server routes or narrowly scoped database functions.
- Existing security-definer helpers use an empty search path and are not exposed for direct anon/authenticated execution in the inspected grants. Keep privileged helpers server-only.
- The Supabase advisor has outstanding foreign-key indexing recommendations. Review query plans and add indexes selectively rather than blindly applying every suggestion.

## Implementation update — 2026-12-31

The additive migration `20261231215653_answer_evaluations_and_background_jobs` has now been applied and verified.

- Added `answer_evaluations` with answer ownership, evaluation-version metadata, independent run history, structured result, status/failure fields, usage metadata and current-run constraints.
- Added `background_jobs` with idempotency, bounded retries, delayed availability and worker-lock fields.
- Added `claim_background_jobs`, which uses `FOR UPDATE SKIP LOCKED` and is executable by `service_role` only.
- RLS is enabled on both tables. Authenticated users have read-only access to their own answer evaluations. Background jobs have no client policies and remain server-only.
- Verification confirmed both tables exist, both have RLS enabled, and anon/authenticated roles cannot claim jobs.

The existing attempt-level `evaluations` table remains responsible for the combined report. No existing user data was changed and no existing RLS policy was relaxed.

## Next additive migration plan

Implement and test organisation/membership structures separately after the tenant boundary and membership rules are fully specified. Then build the trusted assessment orchestration and queue worker services.
