-- MindGate answer evaluation worker foundation
insert into public.evaluation_versions(kind, version, rubric_version, schema_version, description)
values (
  'evaluation',
  'answer-eval-1.0',
  'mindgate-dimension-rubric-1.0',
  'answer-result-1.0',
  'First versioned answer-level evaluation contract. Observations must be grounded in the submitted response and must communicate uncertainty.'
)
on conflict (kind, version) do nothing;

create or replace function public.claim_answer_evaluation_jobs(p_worker_id text, p_limit integer default 5)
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
    select j.id
    from public.background_jobs as j
    where j.job_type = 'answer_evaluation'
      and j.status in ('queued', 'retry_wait')
      and j.available_at <= pg_catalog.now()
      and j.attempt_count < j.max_attempts
    order by j.available_at, j.created_at
    for update skip locked
    limit least(greatest(coalesce(p_limit, 5), 1), 10)
  )
  update public.background_jobs as j
  set status = 'running',
      attempt_count = j.attempt_count + 1,
      locked_at = pg_catalog.now(),
      locked_by = left(pg_catalog.btrim(p_worker_id), 100),
      updated_at = pg_catalog.now()
  from candidates
  where j.id = candidates.id
  returning j.*;
end;
$function$;

revoke all on function public.claim_answer_evaluation_jobs(text, integer) from public, anon, authenticated;
grant execute on function public.claim_answer_evaluation_jobs(text, integer) to service_role;

create index if not exists background_jobs_answer_eval_ready_idx
on public.background_jobs (available_at, created_at)
where job_type = 'answer_evaluation' and status in ('queued', 'retry_wait');
