import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ userId: string }> };
type Detail = {
  user: {
    id: string; email: string | null; display_name: string;
    email_confirmed_at: string | null; created_at: string;
    last_sign_in_at: string | null; staff_role: string | null;
    consents: Array<{kind:string;granted:boolean;policy_version:string;source:string;created_at:string}>;
  };
  attempts: Array<{
    id:string;status:string;framework_version:string;created_at:string;
    submitted_at:string|null;evaluated_at:string|null;
    evaluations:Array<{id:string;status:string;is_current:boolean;prompt_version:string;rubric_version:string;provider:string|null;model:string|null;report:unknown;error_code:string|null;created_at:string;completed_at:string|null}>;
    dimension_observations:Array<{dimension:string;evidence_level:string;observation:string}>;
  }>;
};

type AdminDetailRpcClient = { rpc: (name: "admin_user_detail", args: { p_user_id: string }) => Promise<{ data: unknown; error: { message: string } | null }> };

export default async function AdminUserDetail({params}:Props) {
  const {userId}=await params;
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const staffRpc = supabase as unknown as { rpc: (name: "is_mindgate_staff") => Promise<{ data: boolean | null }> };
  const {data:allowed}=await staffRpc.rpc("is_mindgate_staff");
  if(!allowed) redirect("/dashboard");
  const adminClient = supabase as unknown as AdminDetailRpcClient;
  const {data,error}=await adminClient.rpc("admin_user_detail",{p_user_id:userId});
  if(error) {
    if(String(error.message).includes("USER_NOT_FOUND")) notFound();
    return <main className="min-h-screen bg-mist p-8"><Link href="/admin" className="text-sm text-violet">← Admin board</Link><p className="mt-8">Unable to load this account review.</p></main>;
  }
  const detail=data as Detail;
  const person=detail.user;
  return <main className="min-h-screen bg-mist text-ink">
    <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6"><Link href="/admin" className="text-sm font-semibold text-violet">← User directory</Link><Link href="/admin/processing" className="text-xs font-semibold text-violet">Processing monitor</Link></nav>
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[.2em] text-violet">ADMIN / USER REVIEW</p>
      <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">{person.display_name || "Unnamed account"}</h1>
      <p className="mt-2 break-all text-sm text-ink/55">{person.email}</p>
      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs text-ink/45">ACCOUNT CREATED</p><p className="mt-2 font-semibold">{new Date(person.created_at).toLocaleString()}</p></article>
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs text-ink/45">EMAIL STATUS</p><p className="mt-2 font-semibold">{person.email_confirmed_at ? "Verified" : "Not verified"}</p></article>
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs text-ink/45">LAST SIGN IN</p><p className="mt-2 font-semibold">{person.last_sign_in_at ? new Date(person.last_sign_in_at).toLocaleString() : "No sign-in recorded"}</p></article>
      </div>
      <section className="mt-10"><h2 className="text-2xl font-semibold">Assessment performance</h2><p className="mt-1 text-xs text-ink/45">Historical attempts and current report snapshots. No pass/fail or ranking is assigned.</p>
        {!detail.attempts.length ? <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-7 text-sm text-ink/50">This account has not submitted an assessment yet.</div> : <div className="mt-5 space-y-4">
          {detail.attempts.map((attempt,index)=><article key={attempt.id} className="rounded-2xl border border-ink/10 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold text-violet">ATTEMPT {detail.attempts.length-index}</p><p className="mt-1 text-sm font-semibold">{new Date(attempt.created_at).toLocaleString()}</p></div><span className="rounded-full bg-mist px-3 py-1 text-xs capitalize text-ink/60">{attempt.status.replaceAll("_"," ")}</span></div>
            <p className="mt-2 text-[11px] text-ink/40">Framework {attempt.framework_version} · Submitted {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : "—"} · Evaluated {attempt.evaluated_at ? new Date(attempt.evaluated_at).toLocaleString() : "—"}</p>
            {attempt.dimension_observations?.length>0 && <div className="mt-5 grid gap-3 md:grid-cols-2">{attempt.dimension_observations.map((obs,i)=><div key={i} className="rounded-xl bg-mist p-4"><div className="flex flex-wrap items-start justify-between gap-2"><p className="min-w-0 break-words text-sm font-semibold">{obs.dimension}</p><span className="text-[10px] uppercase tracking-wide text-violet">{obs.evidence_level}</span></div><p className="mt-2 text-xs leading-6 text-ink/65">{obs.observation}</p></div>)}</div>}
            {attempt.evaluations?.map(ev=><div key={ev.id} className="mt-5 border-t border-ink/10 pt-5"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-semibold">Combined assessment report</p><span className="text-xs capitalize text-ink/50">{ev.status}</span></div><p className="mt-1 text-[11px] text-ink/40">Provider {ev.provider || "—"} · Model {ev.model || "—"} · Rubric {ev.rubric_version}</p>{ev.report ? <pre className="mt-4 max-h-[32rem] max-w-full overflow-auto whitespace-pre-wrap break-words rounded-xl bg-mist p-4 text-xs leading-6 text-ink/75">{JSON.stringify(ev.report,null,2)}</pre> : <p className="mt-3 text-xs text-ink/50">{ev.error_code ? `Evaluation error: ${ev.error_code}` : "No report payload is available."}</p>}</div>)}
          </article>)}
        </div>}
      </section>
      <section className="mt-10 rounded-2xl border border-ink/10 bg-white p-6"><h2 className="text-lg font-semibold">Consent history</h2><div className="mt-4 space-y-3">{person.consents.map((c,i)=><div key={i} className="flex flex-wrap justify-between gap-2 border-b border-ink/8 pb-3 text-xs"><span className="font-medium">{c.kind.replaceAll("_"," ")} · {c.granted ? "Granted" : "Not granted"}</span><span className="text-ink/45">{c.policy_version} · {c.source} · {new Date(c.created_at).toLocaleString()}</span></div>)}</div></section>
      <p className="mt-6 text-[11px] text-ink/40">This access was recorded in the administrative audit log. Use these observations as developmental evidence, not as definitive predictions about the person.</p>
    </section>
  </main>;
}
