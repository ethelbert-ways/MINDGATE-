-- Recover answer-evaluation and report jobs orphaned by terminated serverless invocations.
-- A three-minute lease is comfortably longer than either worker's execution budget.
-- Reclaimed work does not consume an additional retry attempt for the interrupted execution.

create or replace function public.claim_answer_evaluation_jobs(p_worker_id text, p_limit integer default 1)
returns setof public.background_jobs
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if nullif(pg_catalog.btrim(p_worker_id), '') is null then
    raise exception 'worker_id must not be empty';
  end if;

  return query
  with candidates as (
    select j.id, j.status as previous_status
    from public.background_jobs as j
    where j.job_type = 'answer_evaluation'
      and (
        (j.status in ('queued', 'retry_wait') and j.available_at <= pg_catalog.now())
        or (j.status = 'running' and j.locked_at < pg_catalog.now() - interval '3 minutes')
      )
    order by j.available_at, j.created_at
    for update skip locked
    limit least(greatest(coalesce(p_limit, 1), 1), 1)
  )
  update public.background_jobs as j
  set status = 'running',
      attempt_count = case
        when candidates.previous_status = 'running'
          then pg_catalog.greatest(j.attempt_count - 1, 0) + 1
        else j.attempt_count + 1
      end,
      locked_at = pg_catalog.now(),
      locked_by = pg_catalog.left(pg_catalog.btrim(p_worker_id), 100),
      updated_at = pg_catalog.now()
  from candidates
  where j.id = candidates.id
  returning j.*;
end;
$function$;

create or replace function public.claim_attempt_report_jobs(p_worker_id text, p_limit integer default 1)
returns setof public.background_jobs
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if nullif(pg_catalog.btrim(p_worker_id), '') is null then
    raise exception 'worker_id must not be empty';
  end if;

  return query
  with candidates as (
    select j.id, j.status as previous_status
    from public.background_jobs as j
    where j.job_type = 'attempt_report'
      and (
        (j.status in ('queued', 'retry_wait') and j.available_at <= pg_catalog.now())
        or (j.status = 'running' and j.locked_at < pg_catalog.now() - interval '3 minutes')
      )
    order by j.available_at, j.created_at
    for update skip locked
    limit least(greatest(coalesce(p_limit, 1), 1), 1)
  )
  update public.background_jobs as j
  set status = 'running',
      attempt_count = case
        when candidates.previous_status = 'running'
          then pg_catalog.greatest(j.attempt_count - 1, 0) + 1
        else j.attempt_count + 1
      end,
      locked_at = pg_catalog.now(),
      locked_by = pg_catalog.left(pg_catalog.btrim(p_worker_id), 100),
      updated_at = pg_catalog.now()
  from candidates
  where j.id = candidates.id
  returning j.*;
end;
$function$;

revoke all on function public.claim_answer_evaluation_jobs(text, integer) from public, anon, authenticated;
grant execute on function public.claim_answer_evaluation_jobs(text, integer) to service_role;
revoke all on function public.claim_attempt_report_jobs(text, integer) from public, anon, authenticated;
grant execute on function public.claim_attempt_report_jobs(text, integer) to service_role;
