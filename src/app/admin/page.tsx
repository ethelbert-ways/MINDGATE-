import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type DirectoryUser = {
  id: string; email: string | null; display_name: string;
  email_confirmed_at: string | null; created_at: string;
  last_sign_in_at: string | null; attempt_count: number;
  evaluated_count: number; staff_role: string | null;
};
type DirectoryResult = { users: DirectoryUser[]; total: number; limit: number; offset: number; generated_at: string };
type AdminRpcClient = { rpc: (name: string, args: Record<string, string | number | null>) => Promise<{ data: unknown; error: { message: string } | null }> };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page: pageParam = "1" } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam, 10) || 1);
  const pageSize = 50;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const staffRpc = supabase as unknown as { rpc: (name: "is_mindgate_staff") => Promise<{ data: boolean | null }> };
  const [{ data: allowed }, { data: isAdmin }] = await Promise.all([staffRpc.rpc("is_mindgate_staff"), supabase.rpc("is_mindgate_admin")]);
  if (!allowed) redirect("/dashboard");
  const adminClient = supabase as unknown as AdminRpcClient;
  const { data, error } = await adminClient.rpc("admin_user_directory", {
    p_search: q.trim() || null, p_limit: pageSize, p_offset: (page - 1) * pageSize
  });
  const result = data as DirectoryResult | null;
  const users = result?.users || [];

  return <main className="min-h-screen bg-mist text-ink">
    <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
      <Link href="/dashboard" className="text-sm font-semibold text-violet">← Personal workspace</Link>
      <span className="text-sm font-semibold">MindGate / Administration</span>
    </nav>
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[.2em] text-violet">PLATFORM CONTROL CENTRE</p>
      <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">Admin board</h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-ink/60">Review account activity, assessment outcomes and operational health. Personal assessment records are accessible only to authorised administrators and access to individual records is audited.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/admin/feedback" className="rounded-2xl border border-ink/10 bg-white p-5 transition hover:border-violet"><p className="text-xs font-semibold text-ink/45">USER VOICE</p><p className="mt-3 text-xl font-semibold">Feedback inbox ↗</p><p className="mt-1 text-xs text-ink/55">General feedback and suggestions</p></Link>
        <Link href="/admin/assessment-reviews" className="rounded-2xl border border-ink/10 bg-white p-5 transition hover:border-violet"><p className="text-xs font-semibold text-ink/45">ASSESSMENT QUALITY</p><p className="mt-3 text-xl font-semibold">Review requests ↗</p><p className="mt-1 text-xs text-ink/55">Human review, corrections and responses</p></Link>
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold text-ink/45">REGISTERED ACCOUNTS</p><p className="mt-3 text-3xl font-semibold">{result?.total ?? "—"}</p></article>
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold text-ink/45">ACCOUNTS WITH ASSESSMENTS</p><p className="mt-3 text-3xl font-semibold">{users.filter(x=>x.attempt_count>0).length}{result && result.total>100 ? "+" : ""}</p><p className="mt-1 text-xs text-ink/40">On this page</p></article>
        {isAdmin ? <Link href="/admin/processing" className="rounded-2xl border border-ink/10 bg-ink p-5 text-white transition hover:bg-violet"><p className="text-xs font-semibold text-white/55">SYSTEM OPERATIONS</p><p className="mt-3 text-xl font-semibold">Processing monitor ↗</p><p className="mt-1 text-xs text-white/55">Background jobs, evaluation states and retries</p></Link> : <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold text-ink/45">STAFF ACCESS</p><p className="mt-3 text-xl font-semibold">Read-only reviewer</p><p className="mt-1 text-xs text-ink/55">User review access only</p></article>}{isAdmin && <Link href="/admin/staff" className="rounded-2xl border border-ink/10 bg-white p-5 transition hover:border-violet"><p className="text-xs font-semibold text-ink/45">ACCESS GOVERNANCE</p><p className="mt-3 text-xl font-semibold">Staff roles ↗</p><p className="mt-1 text-xs text-ink/55">Grant or revoke admin and reviewer access</p></Link>}
      </div>
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold tracking-[.18em] text-violet">PEOPLE</p><h2 className="mt-2 text-2xl font-semibold">User directory</h2><p className="mt-1 text-xs text-ink/45">{result?.total ?? 0} matching accounts · page {page} of {Math.max(1, Math.ceil((result?.total ?? 0) / pageSize))}</p></div>
          <form action="/admin" method="get" className="flex w-full max-w-md gap-2">
            <input name="q" defaultValue={q} placeholder="Search name or email" className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-violet"/>
            <button className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Search</button>
          </form>
        </div>
        {error ? <div className="mt-5 rounded-2xl bg-white p-6 text-sm text-rose-700">Unable to load the user directory. Check admin access and try again.</div> : <div className="mt-5 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          {!users.length ? <p className="p-7 text-sm text-ink/50">No matching accounts were found.</p> : <div className="divide-y divide-ink/8">
            {users.map(person=><Link key={person.id} href={`/admin/users/${person.id}`} className="flex flex-col gap-3 p-5 transition hover:bg-mist sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0"><p className="font-semibold">{person.display_name || "Unnamed account"}</p><p className="mt-1 break-all text-xs text-ink/55">{person.email || "No email"}</p><p className="mt-2 text-[11px] text-ink/40">Joined {new Date(person.created_at).toLocaleDateString()} · {person.email_confirmed_at ? "Email verified" : "Email unverified"}</p></div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-ink/55"><span>{person.attempt_count} attempts</span><span>{person.evaluated_count} reports</span>{person.staff_role && <span className="rounded-full bg-violet/10 px-3 py-1 font-semibold text-violet">{person.staff_role}</span>}<span className="font-semibold text-violet">Review →</span></div>
            </Link>)}
          </div>}
        </div>}
      </section>
      {result && result.total > pageSize && <div className="mt-6 flex items-center justify-between"><Link aria-disabled={page<=1} className={`rounded-full border px-4 py-2 text-xs font-semibold ${page<=1 ? "pointer-events-none opacity-30" : "border-ink/15 bg-white text-violet"}`} href={`/admin?q=${encodeURIComponent(q)}&page=${Math.max(1,page-1)}`}>← Previous</Link><span className="text-xs text-ink/45">Showing {result.offset+1}–{Math.min(result.offset+result.limit,result.total)} of {result.total}</span><Link aria-disabled={page>=Math.ceil(result.total/pageSize)} className={`rounded-full border px-4 py-2 text-xs font-semibold ${page>=Math.ceil(result.total/pageSize) ? "pointer-events-none opacity-30" : "border-ink/15 bg-white text-violet"}`} href={`/admin?q=${encodeURIComponent(q)}&page=${page+1}`}>Next →</Link></div>}
      <p className="mt-6 text-[11px] leading-5 text-ink/40">The directory displays account and aggregate activity metadata. Opening an individual profile records an audit event. This board does not assign employability, intelligence or human-worth scores.</p>
    </section>
  </main>;
}
