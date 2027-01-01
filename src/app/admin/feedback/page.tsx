import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FeedbackStatusControl } from "@/components/admin/feedback-status-control";

type FeedbackItem = {
  id: string;
  user_email: string;
  category: string;
  rating: number | null;
  message: string;
  source: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

const categoryLabels: Record<string, string> = {
  general: "General feedback / review",
  bug: "Bug report",
  assessment_correction: "Assessment correction",
  suggestion: "Feature suggestion",
  other: "Other"
};

export default async function AdminFeedbackPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: staff } = await supabase.rpc("is_mindgate_staff");
  if (!staff) redirect("/dashboard");

  const { data: feedback, error } = await supabase.from("user_feedback")
    .select("id,user_email,category,rating,message,source,status,admin_notes,created_at")
    .order("created_at", { ascending: false }).limit(200);

  return <main className="min-h-screen bg-mist text-ink">
    <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
      <Link href="/admin" className="text-sm font-semibold text-violet">← Admin board</Link>
      <span className="text-sm font-semibold">MindGate / Feedback</span>
    </nav>
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[.2em] text-violet">USER VOICE</p>
      <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">Feedback inbox</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/60">Private feedback submitted by verified MindGate users. Replies can be sent directly to the verified email shown on each submission.</p>
      {error ? <p className="mt-8 rounded-2xl bg-white p-6 text-sm text-red-700">Unable to load feedback. Check staff access and try again.</p> : !feedback?.length ? <p className="mt-8 rounded-2xl border border-ink/10 bg-white p-8 text-sm text-ink/55">No feedback has been submitted yet.</p> : <div className="mt-8 space-y-4">
        {(feedback as FeedbackItem[]).map((item) => <article key={item.id} className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="font-semibold">{categoryLabels[item.category] || item.category}</p><a href={`mailto:${item.user_email}`} className="mt-1 inline-block break-all text-sm text-violet hover:underline">{item.user_email}</a><p className="mt-1 text-[11px] text-ink/40">{new Date(item.created_at).toLocaleString()} · {item.source === "assessment_results" ? "Assessment results" : "Landing page"}</p></div>
            <div className="text-right"><span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold capitalize text-ink/60">{item.status.replaceAll("_", " ")}</span><p className="mt-2 text-xs text-ink/50">{item.rating ? `${item.rating}/5 rating` : "No rating"}</p></div>
          </div>
          <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-ink/75">{item.message}</p>
          <FeedbackStatusControl id={item.id} initialStatus={item.status} />
          {item.admin_notes && <p className="mt-4 rounded-xl bg-mist p-4 text-xs leading-6 text-ink/60">Internal note: {item.admin_notes}</p>}
        </article>)}
      </div>}
      <p className="mt-6 text-[11px] text-ink/40">Showing the latest 200 submissions. Feedback is visible only to authorised staff.</p>
    </section>
  </main>;
}
