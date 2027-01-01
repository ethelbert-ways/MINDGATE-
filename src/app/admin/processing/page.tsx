import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProcessingJobs } from "@/components/admin/processing-jobs";

type Overview = {
  jobs: Array<{ id: string; job_type: string; status: string; attempt_count: number; max_attempts: number; last_error: string | null; created_at: string; updated_at: string; available_at: string }>;
  job_counts: Record<string, number>;
  attempt_counts: Record<string, number>;
  answer_evaluation_counts: Record<string, number>;
  report_evaluation_counts: Record<string, number>;
  generated_at: string;
};

function Count({ label, values }: { label: string; values: Record<string, number> }) {
  const total = Object.values(values || {}).reduce((sum, value) => sum + value, 0);
  return <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold tracking-wide text-ink/50">{label}</p><p className="mt-3 text-3xl font-semibold">{total}</p><p className="mt-2 break-words text-xs leading-5 text-ink/45">{Object.entries(values || {}).map(([key, value]) => `${key.replaceAll("_"," ")}: ${value}`).join(" · ") || "No records"}</p></article>;
}

export default async function AdminProcessingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: allowed, error: accessError } = await supabase.rpc("is_mindgate_admin");
  if (accessError || !allowed) redirect("/dashboard");
  const { data, error } = await supabase.rpc("admin_processing_overview");
  const overview = data as Overview | null;
  return <main className="min-h-screen bg-mist text-ink">
    <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6"><Link href="/dashboard" className="text-sm font-semibold text-violet">← Personal workspace</Link><span className="text-sm font-semibold">MindGate / Admin</span></nav>
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[.2em] text-violet">OPERATIONS / PROCESSING</p>
      <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">Assessment processing</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/60">Operational visibility for background jobs and evaluation status. User responses and personal report content are intentionally excluded.</p>
      {error || !overview ? <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-6 text-sm">Processing data is temporarily unavailable.</div> : <>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Count label="BACKGROUND JOBS" values={overview.job_counts}/>
          <Count label="ASSESSMENT ATTEMPTS" values={overview.attempt_counts}/>
          <Count label="ANSWER EVALUATIONS" values={overview.answer_evaluation_counts}/>
          <Count label="COMBINED REPORTS" values={overview.report_evaluation_counts}/>
        </div>
        <div className="mt-10"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-semibold">Recent jobs</h2><p className="mt-1 text-xs text-ink/45">Latest 50 · IDs only · no answer content</p></div><p className="text-xs text-ink/40">Updated {new Date(overview.generated_at).toLocaleString()}</p></div>
          <ProcessingJobs jobs={overview.jobs || []}/>
        </div>
      </>}
    </section>
  </main>;
}
