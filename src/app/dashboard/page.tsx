import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StartAssessmentButton } from "@/components/start-assessment-button";
import { NotificationCenter } from "@/components/notification-center";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, { data: attempts, error }, { data: isAdmin }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("assessment_attempts").select("id,status,created_at,submitted_at,evaluated_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
    (supabase as unknown as { rpc: (name: "is_mindgate_staff") => Promise<{ data: boolean | null }> }).rpc("is_mindgate_staff")
  ]);

  const displayName = profile?.display_name || user.email?.split("@")[0] || "there";

  return (
    <main className="min-h-screen bg-mist text-ink">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-y-4 px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-sm font-bold text-signal">M</span><span className="text-lg font-semibold tracking-tight">mindgate<span className="text-violet">.</span></span></Link>
        <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto"><NotificationCenter userId={user.id} />{isAdmin && <Link href="/admin" className="text-xs font-semibold text-violet hover:underline">Admin</Link>}<form action="/auth/signout" method="post"><button className="rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-semibold transition hover:border-violet hover:text-violet">Sign out</button></form></div>
      </nav>
      <section className="mx-auto max-w-7xl px-6 pb-20 pt-10 lg:px-10">
        <p className="text-xs font-semibold tracking-[.2em] text-violet">PERSONAL WORKSPACE</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">Welcome, {displayName}.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-ink/60">This is your private space to understand your thinking, reflect on what you demonstrate, and follow your development over time.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-[1.15fr_.85fr]">
          <div className="rounded-[1.7rem] bg-ink p-8 text-white sm:p-10">
            <p className="text-xs font-semibold tracking-[.18em] text-signal">YOUR NEXT STEP</p>
            <h2 className="mt-5 max-w-lg text-3xl font-semibold tracking-[-.04em]">Your thinking, explored from five different angles.</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-white/55">Start an assessment whenever you are ready. Your responses are saved as you work, then reviewed across five different dimensions.</p>
            <StartAssessmentButton />
          </div>
          <div className="rounded-[1.7rem] border border-ink/10 bg-white p-8">
            <p className="text-xs font-semibold tracking-[.18em] text-violet">YOUR ACTIVITY</p>
            <p className="mt-5 text-4xl font-semibold tracking-tight">{error ? "—" : attempts?.length ?? 0}</p>
            <p className="mt-2 text-sm text-ink/55">Assessment attempts</p>
            <div className="mt-7 border-t border-ink/10 pt-5 text-xs leading-6 text-ink/45">{error ? "Activity history is temporarily unavailable." : attempts?.length ? "Your recent attempts will appear in the history section." : "Your assessment history will appear here after your first attempt."}</div>
          </div>
        </div>
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold tracking-[.18em] text-violet">RECENT HISTORY</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Your journey so far</h2></div><span className="text-xs text-ink/40">Private to your account</span></div>
          <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-6">
            {!attempts?.length ? <p className="text-sm text-ink/50">Nothing here yet. Your first assessment will create your starting point.</p> : <ul className="divide-y divide-ink/8">{attempts.map((attempt) => <li key={attempt.id} className="flex flex-col gap-3 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"><div><span className="font-medium">Assessment attempt</span><p className="mt-1 text-[11px] text-ink/40">{new Date(attempt.created_at).toLocaleDateString()}</p></div><div className="flex flex-wrap items-center gap-3"><span className="text-xs capitalize text-ink/50">{attempt.status.replaceAll("_", " ")}</span>{attempt.status === "draft" ? <Link href={`/dashboard/assessment/${attempt.id}`} className="text-xs font-semibold text-violet hover:underline">Continue →</Link> : ["submitted", "evaluating", "evaluated", "evaluation_failed"].includes(attempt.status) ? <Link href={`/dashboard/assessment/${attempt.id}/results`} className="text-xs font-semibold text-violet hover:underline">{attempt.status === "evaluated" ? "View report →" : "View status →"}</Link> : null}</div></li>)}</ul>}
          </div>
        </section>
      </section>
    </main>
  );
}
