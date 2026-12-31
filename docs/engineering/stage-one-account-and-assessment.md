# MindGate Stage One implementation notes

## Personal account foundation

- Email/password registration and sign-in use Supabase Auth.
- Email verification uses the /auth/callback route and exchanges the PKCE code for a session.
- Password recovery uses Supabase's recovery email flow and /reset-password.
- The auth-user trigger creates the corresponding profile and records registration consent for terms, privacy and AI processing.
- The personal dashboard verifies the session on the server and reads only the signed-in user's profile and attempt history.
- No phone number is required.

The Terms of Service and Privacy Notice pages are initial product drafts, not launch-approved legal documents. They require jurisdiction-specific review and confirmation against the final provider configuration.

## Framework baseline

- Framework version: MGF-1.0
- 11 dimensions seeded in stable order.
- 22 dimension subskills seeded.
- 22 curated open-ended questions seeded, two per dimension.
- Seed questions are stored as source=seed, status=approved, prompt_version=seed-v1.
- Each question is mapped to one dimension and one subskill.
- Question text is snapshotted into each assessment attempt, so later question-bank edits do not rewrite history.

## Assessment lifecycle

The following authenticated RPC functions are the trusted write boundary. Direct client inserts remain blocked by RLS.

1. create_assessment_attempt()
   - Requires an authenticated user and recorded AI-processing consent.
   - Creates a draft attempt under framework MGF-1.0.
   - Selects five different active dimensions and one approved question per dimension.
   - Writes immutable question and dimension snapshots.
   - Updates question usage counters.

2. save_assessment_answer(attempt_id, assessment_question_id, draft_text)
   - Confirms that the signed-in user owns the draft attempt and question.
   - Creates or updates that question's draft response.
   - Refuses writes after submission.

3. submit_assessment_attempt(attempt_id)
   - Requires exactly five non-empty responses.
   - Locks the attempt by changing its state from draft to submitted.
   - Copies draft text into immutable submitted text.
   - Enqueues five answer-evaluation jobs and one combined-report job using idempotency keys.

The application includes an autosaving five-question workspace and server-protected route. Evaluation workers and report generation are not yet implemented, so submitted attempts will remain queued until that next stage is delivered.

## Security and verification notes

- User reads are constrained by existing RLS policies.
- Assessment writes go through security-definer functions with an empty search path and authenticated-only execute grants.
- Anonymous users cannot create, save or submit assessments through these functions.
- The background job table remains inaccessible to ordinary client roles.
- End-to-end registration, email delivery and a real signed-in assessment submission still need a real test account and confirmation of the Supabase Auth redirect allow-list.
