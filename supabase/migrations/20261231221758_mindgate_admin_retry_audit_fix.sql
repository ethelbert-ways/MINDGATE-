-- Preserve the pre-retry status in the audit record.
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
