-- Staff role governance: administrators manage staff; reviewers receive read-only user review access.
create or replace function public.is_mindgate_staff()
returns boolean
language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.admin_roles r
    where r.user_id = auth.uid() and r.role in ('admin'::public.staff_role, 'reviewer'::public.staff_role)
  );
$function$;
revoke all on function public.is_mindgate_staff() from public, anon;
grant execute on function public.is_mindgate_staff() to authenticated;

create or replace function public.admin_user_directory(
  p_search text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $function$
declare v_users jsonb; v_total integer;
begin
  if not public.is_mindgate_staff() then raise exception 'STAFF_REQUIRED' using errcode = '42501'; end if;
  p_limit := least(greatest(coalesce(p_limit,50),1),100);
  p_offset := greatest(coalesce(p_offset,0),0);
  select count(*)::integer into v_total
  from auth.users u left join public.profiles p on p.id=u.id
  where p_search is null or btrim(p_search)='' or u.email ilike '%'||btrim(p_search)||'%' or coalesce(p.display_name,'') ilike '%'||btrim(p_search)||'%';
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_users
  from (
    select u.id,u.email,u.email_confirmed_at,u.created_at,u.last_sign_in_at,
      coalesce(p.display_name,'') as display_name,
      coalesce(a.attempt_count,0) as attempt_count,
      coalesce(a.evaluated_count,0) as evaluated_count,
      ar.role as staff_role
    from auth.users u
    left join public.profiles p on p.id=u.id
    left join lateral (
      select count(*)::integer as attempt_count,
        count(*) filter(where status='evaluated')::integer as evaluated_count
      from public.assessment_attempts aa where aa.user_id=u.id
    ) a on true
    left join public.admin_roles ar on ar.user_id=u.id
    where p_search is null or btrim(p_search)='' or u.email ilike '%'||btrim(p_search)||'%' or coalesce(p.display_name,'') ilike '%'||btrim(p_search)||'%'
    order by u.created_at desc limit p_limit offset p_offset
  ) x;
  return jsonb_build_object('users',v_users,'total',v_total,'limit',p_limit,'offset',p_offset,'generated_at',pg_catalog.now());
end;
$function$;
revoke all on function public.admin_user_directory(text,integer,integer) from public,anon;
grant execute on function public.admin_user_directory(text,integer,integer) to authenticated;

create or replace function public.admin_user_detail(p_user_id uuid)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $function$
declare v_user jsonb; v_attempts jsonb;
begin
  if not public.is_mindgate_staff() then raise exception 'STAFF_REQUIRED' using errcode = '42501'; end if;
  select jsonb_build_object(
    'id',u.id,'email',u.email,'email_confirmed_at',u.email_confirmed_at,'created_at',u.created_at,
    'last_sign_in_at',u.last_sign_in_at,'display_name',coalesce(p.display_name,''),'staff_role',ar.role,
    'consents',coalesce((select jsonb_agg(jsonb_build_object('kind',c.kind,'granted',c.granted,'policy_version',c.policy_version,'source',c.source,'created_at',c.created_at) order by c.created_at desc) from public.consent_records c where c.user_id=u.id),'[]'::jsonb)
  ) into v_user
  from auth.users u left join public.profiles p on p.id=u.id left join public.admin_roles ar on ar.user_id=u.id
  where u.id=p_user_id;
  if v_user is null then raise exception 'USER_NOT_FOUND' using errcode = 'P0002'; end if;
  select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc),'[]'::jsonb) into v_attempts
  from (
    select aa.id,aa.status,aa.framework_version,aa.created_at,aa.submitted_at,aa.evaluated_at,
      coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'status',e.status,'is_current',e.is_current,'prompt_version',e.prompt_version,'rubric_version',e.rubric_version,'provider',e.provider,'model',e.model,'report',e.report,'error_code',e.error_code,'created_at',e.created_at,'completed_at',e.completed_at) order by e.created_at desc) from public.evaluations e where e.attempt_id=aa.id and e.is_current=true),'[]'::jsonb) as evaluations,
      coalesce((select jsonb_agg(jsonb_build_object('dimension',d.name,'evidence_level',obs.evidence_level,'observation',obs.observation) order by d.sort_order) from public.dimension_observations obs join public.dimensions d on d.id=obs.dimension_id where obs.attempt_id=aa.id),'[]'::jsonb) as dimension_observations
    from public.assessment_attempts aa where aa.user_id=p_user_id order by aa.created_at desc limit 100
  ) a;
  insert into public.audit_logs(actor_id,actor_role,action,target_type,target_id,metadata)
  values(auth.uid(),'staff','staff.user.view','user',p_user_id::text,jsonb_build_object('attempt_count',jsonb_array_length(v_attempts)));
  return jsonb_build_object('user',v_user,'attempts',v_attempts);
end;
$function$;
revoke all on function public.admin_user_detail(uuid) from public,anon;
grant execute on function public.admin_user_detail(uuid) to authenticated;

create or replace function public.admin_staff_directory()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $function$
declare v_staff jsonb;
begin
  if not public.is_mindgate_admin() then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('user_id',u.id,'email',u.email,'display_name',coalesce(p.display_name,''),'role',r.role,'granted_at',r.created_at) order by r.created_at),'[]'::jsonb)
  into v_staff
  from public.admin_roles r join auth.users u on u.id=r.user_id
  left join public.profiles p on p.id=u.id;
  return v_staff;
end;
$function$;
revoke all on function public.admin_staff_directory() from public,anon;
grant execute on function public.admin_staff_directory() to authenticated;

create or replace function public.admin_set_staff_role(p_email text,p_role public.staff_role)
returns boolean
language plpgsql security definer set search_path = ''
as $function$
declare v_target_id uuid; v_previous_role public.staff_role; v_email text;
begin
  if not public.is_mindgate_admin() then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
  v_email := lower(btrim(coalesce(p_email,'')));
  if v_email='' then raise exception 'EMAIL_REQUIRED'; end if;
  perform pg_catalog.pg_advisory_xact_lock(73194721);
  select id into v_target_id from auth.users where lower(email)=v_email limit 1;
  if v_target_id is null then raise exception 'USER_NOT_FOUND' using errcode='P0002'; end if;
  select role into v_previous_role from public.admin_roles where user_id=v_target_id for update;
  if p_role is null then
    if v_target_id=auth.uid() then raise exception 'SELF_ROLE_REMOVAL_BLOCKED'; end if;
    if v_previous_role='admin'::public.staff_role and (select count(*) from public.admin_roles where role='admin'::public.staff_role)<=1 then
      raise exception 'LAST_ADMIN_PROTECTED';
    end if;
    delete from public.admin_roles where user_id=v_target_id;
  else
    insert into public.admin_roles(user_id,role,granted_by) values(v_target_id,p_role,auth.uid())
    on conflict(user_id) do update set role=excluded.role,granted_by=excluded.granted_by,created_at=pg_catalog.now();
  end if;
  insert into public.audit_logs(actor_id,actor_role,action,target_type,target_id,metadata)
  values(auth.uid(),'admin','admin.staff.role_change','user',v_target_id::text,
    jsonb_build_object('email',v_email,'previous_role',v_previous_role,'new_role',p_role));
  return true;
end;
$function$;
revoke all on function public.admin_set_staff_role(text,public.staff_role) from public,anon;
grant execute on function public.admin_set_staff_role(text,public.staff_role) to authenticated;
