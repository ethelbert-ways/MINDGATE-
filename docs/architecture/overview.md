# MindGate architecture overview

## Architectural shape

Start with a modular monolith using the Next.js App Router. Keep domain boundaries explicit so modules can be extracted later only when operational evidence justifies it.

### Initial domains

- Identity and access: authentication, profiles, consent, account lifecycle.
- Assessment: attempts, selected questions, answers, status and immutable snapshots.
- Question intelligence: dimension framework, subskills, generated question pool, validation and versioning.
- Evaluation: independent answer evaluations, combined attempt report, rubric and prompt versions.
- Development: activities, recommendations and progress history.
- Administration: role checks, content controls, review queues and audit records.
- Organisation boundary: future organisations and memberships; no organisation receives access to personal history by default.

## Approved assessment decisions

1. Generate and validate questions ahead of time, then serve from a controlled pool.
2. Each attempt covers five different dimensions.
3. Evaluate each answer independently, then create the combined report.
4. Use database-backed asynchronous job processing.
5. Preserve immutable historical snapshots of questions, answers, framework versions, rubric/prompt versions and reports.

## AI boundaries

All AI calls must be server-side through a provider adapter. Do not send unnecessary personally identifying information to a provider. Validate structured output before persistence. Record provider/model and prompt/rubric versions. Failed jobs must remain visibly failed or retryable; never fabricate a completed report.

## Data and security

- Supabase Postgres is the system of record.
- Supabase Auth owns identity.
- RLS is mandatory for user-owned data.
- Privileged operations must execute in trusted server contexts.
- Service-role credentials must never reach the browser.
- Organisation access must be explicit and scoped.
- Historical assessment artefacts must not silently change when current frameworks evolve.

## Existing database

An existing Supabase project already contains 21 public tables and three migration records. Do not reset or recreate it. Reconcile the live schema and recover a trustworthy source-controlled baseline before applying new migrations.
