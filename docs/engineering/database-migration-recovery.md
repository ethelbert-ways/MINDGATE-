# Database migration recovery status

## Verified production migration history

The connected Supabase project currently records these applied migration versions:

- `20261227055505_core_schema`
- `20261227055507_security`
- `20261227064729_app_functions`
- `20261231215653_answer_evaluations_and_background_jobs`
- `20261231220158_registration_consent_capture`
- `20261231220332_seed_mindgate_framework_and_questions`
- `20261231220354_assessment_lifecycle_functions`
- `20261231220936_mindgate_answer_evaluation_worker_foundation`
- `20261231221230_mindgate_attempt_report_worker_foundation`
- `20261231221737_mindgate_admin_processing_controls`
- `20261231221758_mindgate_admin_retry_audit_fix`

The seven later migration files are now named to match the versions recorded by Supabase. The first migration file is also present and aligned.

## Remaining baseline gap

The SQL source files for the first three applied migrations (`core_schema`, `security`, and `app_functions`) were not present in the GitHub repository or its reachable commit history. Supabase's migration history records their version and name, but not their original SQL body.

They have deliberately **not** been recreated from guesses. A fabricated baseline could omit constraints, grants, indexes, triggers, RLS policies, or function privileges and make a fresh environment behave differently from production.

## Safe recovery procedure

1. Obtain a schema-only dump of the connected production database using Supabase's supported database dump workflow, excluding data and platform-managed schemas.
2. Review the dump for secrets, project-specific settings, auth-managed objects, and environment-specific values.
3. Create a reviewed baseline/squash migration for fresh environments, preserving the existing production database and its migration history.
4. Validate the baseline against a disposable Supabase database before using it for any reset or new environment.
5. Keep the production project untouched during this recovery.

## Current operational rule

Do not run `supabase db reset`, replay the initial migrations, or treat this repository as independently reproducible from an empty database until the baseline recovery is completed and validated.
