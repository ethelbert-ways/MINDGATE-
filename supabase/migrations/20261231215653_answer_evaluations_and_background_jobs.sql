-- Add answer-level evaluation history and a server-only background job queue.
-- This migration is additive; existing assessment and report tables are preserved.

BEGIN;

ALTER TABLE public.answers
  ADD CONSTRAINT answers_id_user_id_key UNIQUE (id, user_id);

CREATE TABLE public.answer_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  answer_id uuid NOT NULL,
  user_id uuid NOT NULL,
  evaluation_version_id integer REFERENCES public.evaluation_versions(id) ON DELETE SET NULL,
  prompt_version text NOT NULL,
  rubric_version text NOT NULL,
  provider text,
  model text,
  status public.evaluation_status NOT NULL DEFAULT 'pending',
  run_number integer NOT NULL DEFAULT 1 CHECK (run_number >= 1),
  triggered_by text NOT NULL DEFAULT 'submission'
    CHECK (triggered_by = ANY (ARRAY['submission', 'user_retry', 'admin_retry', 'system'])),
  result jsonb CHECK (result IS NULL OR jsonb_typeof(result) = 'object'),
  error_code text,
  error_message text,
  latency_ms integer CHECK (latency_ms IS NULL OR latency_ms >= 0),
  input_tokens integer CHECK (input_tokens IS NULL OR input_tokens >= 0),
  output_tokens integer CHECK (output_tokens IS NULL OR output_tokens >= 0),
  estimated_cost_usd numeric CHECK (estimated_cost_usd IS NULL OR estimated_cost_usd >= 0),
  is_current boolean NOT NULL DEFAULT false,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT answer_evaluations_answer_user_fkey
    FOREIGN KEY (answer_id, user_id)
    REFERENCES public.answers (id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT answer_evaluations_run_unique UNIQUE (answer_id, run_number),
  CONSTRAINT answer_evaluations_success_has_result
    CHECK (status <> 'succeeded' OR result IS NOT NULL),
  CONSTRAINT answer_evaluations_current_is_successful
    CHECK (NOT is_current OR status = 'succeeded')
);

CREATE INDEX answer_evaluations_user_idx
  ON public.answer_evaluations (user_id, created_at DESC);
CREATE INDEX answer_evaluations_answer_idx
  ON public.answer_evaluations (answer_id, created_at DESC);
CREATE UNIQUE INDEX answer_evaluations_one_active
  ON public.answer_evaluations (answer_id)
  WHERE status IN ('pending', 'running');
CREATE UNIQUE INDEX answer_evaluations_one_current
  ON public.answer_evaluations (answer_id)
  WHERE is_current;

ALTER TABLE public.answer_evaluations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.answer_evaluations FROM anon, authenticated;
GRANT SELECT ON TABLE public.answer_evaluations TO authenticated;
GRANT ALL ON TABLE public.answer_evaluations TO service_role;

CREATE POLICY answer_evaluations_own_read
  ON public.answer_evaluations
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE TABLE public.background_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type text NOT NULL
    CHECK (job_type = ANY (ARRAY['question_generation', 'answer_evaluation', 'attempt_report'])),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(payload) = 'object'),
  status text NOT NULL DEFAULT 'queued'
    CHECK (status = ANY (ARRAY['queued', 'running', 'retry_wait', 'completed', 'dead'])),
  idempotency_key text NOT NULL UNIQUE
    CHECK (char_length(idempotency_key) BETWEEN 1 AND 200),
  attempt_count smallint NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts smallint NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 10),
  available_at timestamptz NOT NULL DEFAULT now(),
  locked_at timestamptz,
  locked_by text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT background_jobs_attempt_limit CHECK (attempt_count <= max_attempts)
);

CREATE INDEX background_jobs_claim_idx
  ON public.background_jobs (available_at, created_at)
  WHERE status IN ('queued', 'retry_wait');
CREATE INDEX background_jobs_type_status_idx
  ON public.background_jobs (job_type, status, created_at DESC);

ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.background_jobs FROM anon, authenticated;
GRANT ALL ON TABLE public.background_jobs TO service_role;

CREATE OR REPLACE FUNCTION public.claim_background_jobs(
  p_worker_id text,
  p_limit integer DEFAULT 5
)
RETURNS SETOF public.background_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF nullif(btrim(p_worker_id), '') IS NULL THEN
    RAISE EXCEPTION 'worker_id must not be empty';
  END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT j.id
    FROM public.background_jobs AS j
    WHERE j.status IN ('queued', 'retry_wait')
      AND j.available_at <= pg_catalog.now()
      AND j.attempt_count < j.max_attempts
    ORDER BY j.available_at, j.created_at
    FOR UPDATE SKIP LOCKED
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 5), 1), 25)
  )
  UPDATE public.background_jobs AS j
  SET status = 'running',
      attempt_count = j.attempt_count + 1,
      locked_at = pg_catalog.now(),
      locked_by = left(btrim(p_worker_id), 100),
      updated_at = pg_catalog.now()
  FROM candidates
  WHERE j.id = candidates.id
  RETURNING j.*;
END;
$function$;

REVOKE ALL ON FUNCTION public.claim_background_jobs(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_background_jobs(text, integer) TO service_role;

COMMIT;
