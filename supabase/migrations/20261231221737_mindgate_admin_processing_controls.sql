-- MindGate admin processing monitor and safe retry controls
create or replace function public.is_mindgate_admin()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (select 1 from public.admin_roles r where r.user_id = auth.uid() and r.role = 'admin');
$function$;
revoke all on function public.is_mindgate_admin() from public, anon;
grant execute on function public.is_mindgate_admin() to authenticated;

create or replace function public.admin_processing_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
declare v_jobs jsonb; v_job_counts jsonb; v_attempt_counts jsonb; v_answer_eval_counts jsonb; v_report_eval_counts jsonb;
begin
  if not public.is_mindgate_admin() then raise exception 'ADMIN_REQUIRED' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) into v_jobs
  from (select id, job_type, status, attempt_count, max_attempts, last_error, created_at, updated_at, available_at
        from public.background_jobs order by created_at desc limit 50) x;
  select coalesce(jsonb_object_agg(status, total), '{}'::jsonb) into v_job_counts
  from (select status, count(*)::int total from public.background_jobs group by status) s;
  select coalesce(jsonb_object_agg(status, total), '{}'::jsonb) into v_attempt_counts
  from (select status::text status, count(*)::int total from public.assessment_attempts group by status) s;
  select coalesce(jsonb_object_agg(status, total), '{}'::jsonb) into v_answer_eval_counts
  from (select status::text status, count(*)::int total from public.answer_evaluations group by status) s;
  select coalesce(jsonb_object_agg(status, total), '{}'::jsonb) into v_report_eval_counts
  from (select status::text status, count(*)::int total from public.evaluations group by status) s;
  return jsonb_build_object('jobs',v_jobs,'job_counts',v_job_counts,'attempt_counts',v_attempt_counts,
    'answer_evaluation_counts',v_answer_eval_counts,'report_evaluation_counts',v_report_eval_counts,'generated_at',pg_catalog.now());
end;
$function$;
revoke all on function public.admin_processing_overview() from public, anon;
grant execute on function public.admin_processing_overview() to authenticated;

create or replace function public.admin_retry_background_job(p_job_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_job public.background_jobs%rowtype; v_previous_status text;
begin
  if not public.is_mindgate_admin() then raise exception 'ADMIN_REQUIRED' using errcode = '42501'; end if;
  select status into v_previous_status from public.background_jobs
    where id = p_job_id and status in ('dead','retry_wait') and job_type in ('answer_evaluation','attempt_report') for update;
  if not found then return false; end if;
  update public.background_jobs set status='queued',attempt_count=0,available_at=pg_catalog.now(),
    locked_at=null,locked_by=null,last_error=null,completed_at=null,updated_at=pg_catalog.now()
    where id=p_job_id returning * into v_job;
  insert into public.audit_logs(actor_id,actor_role,action,target_type,target_id,metadata)
    values(auth.uid(),'admin','background_job.retry','background_job',v_job.id::text,
      jsonb_build_object('job_type',v_job.job_type,'previous_status',v_previous_status));
  return true;
end;
$function$;
revoke all on function public.admin_retry_background_job(uuid) from public, anon;
grant execute on function public.admin_retry_background_job(uuid) to authenticated;
