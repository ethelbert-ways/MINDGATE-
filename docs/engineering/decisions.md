# Engineering decisions

## Approved

- Question generation: generate and validate questions ahead of use.
- Attempt composition: five different dimensions per attempt.
- Evaluation: evaluate each answer independently, then create a combined report.
- Background work: database-backed asynchronous jobs.
- History: immutable historical snapshots.

## Implementation constraints

- Preserve the existing Supabase project and its data.
- No destructive schema changes without explicit review.
- Every database change must be a versioned migration.
- AI provider integration must be replaceable behind an adapter.
- No secrets in Git, browser bundles, screenshots or chat.
- Avoid collecting phone numbers or unnecessary sensitive profile data in Stage One.
- Do not treat AI observations as validated psychological, scientific, employment or success predictions.

## Proposed, not yet locked

- Initial AI provider and model.
- Exact queue implementation and worker hosting.
- Final evaluation rubric and dimension subskills.
- Enterprise organisation schema details.
- Observability provider.
