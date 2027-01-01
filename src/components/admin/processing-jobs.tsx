"use client";

import { useState } from "react";

type Job = { id: string; job_type: string; status: string; attempt_count: number; max_attempts: number; last_error: string | null; created_at: string; updated_at: string; available_at: string };

export function ProcessingJobs({ jobs }: { jobs: Job[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  async function retry(id: string) {
    setBusy(id); setNotice("");
    try {
      const response = await fetch(`/api/admin/jobs/${id}/retry`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Retry could not be queued.");
      setNotice("Job queued for retry. Refresh this page to see its updated state.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Retry could not be queued.");
    } finally { setBusy(null); }
  }
  if (!jobs.length) return <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-7 text-sm text-ink/50">No processing jobs have been created yet.</div>;
  return <div className="mt-5 overflow-hidden rounded-2xl border border-ink/10 bg-white">
    {notice && <p role="status" className="border-b border-ink/10 bg-mist px-5 py-3 text-xs text-ink/70">{notice}</p>}
    <div className="divide-y divide-ink/8">
      {jobs.map((job) => <article key={job.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">{job.job_type.replaceAll("_"," ")}</span><span className="rounded-full bg-mist px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink/55">{job.status.replaceAll("_"," ")}</span></div>
          <p className="mt-2 break-all font-mono text-[10px] text-ink/35">{job.id}</p>
          <p className="mt-2 text-xs text-ink/50">Attempts {job.attempt_count}/{job.max_attempts} · Created {new Date(job.created_at).toLocaleString()}</p>
          {job.last_error && <p className="mt-2 text-xs text-rose-700">Failure code: {job.last_error}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <span className="text-[10px] text-ink/40">Updated {new Date(job.updated_at).toLocaleString()}</span>
          {["dead","retry_wait"].includes(job.status) && <button disabled={busy === job.id} onClick={() => retry(job.id)} className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy === job.id ? "Queuing…" : "Retry job"}</button>}
        </div>
      </article>)}
    </div>
  </div>;
}
