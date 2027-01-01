import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FeedbackForm } from "@/components/feedback-form";
import { AssessmentReviewPanel } from "@/components/assessment-review-panel";

type Report = {
  title?: string;
  summary?: string;
  dimensions_assessed?: string[];
  strengths?: string[];
  development_opportunities?: string[];
  recommendations?: string[];
  limitations?: string[];
};
type AnswerResult = { evidence?: string[]; uncertainty?: string };

export default async function AssessmentResultsPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: attempt } = await supabase.from("assessment_attempts")
    .select("id,status,created_at,evaluated_at").eq("id", attemptId).eq("user_id", user.id).maybeSingle();
  if (!attempt) notFound();

  const { data: evaluation } = await supabase.from("evaluations")
    .select("id,report,completed_at").eq("attempt_id", attemptId).eq("user_id", user.id)
    .eq("status", "succeeded").eq("is_current", true).maybeSingle();

  const { data: reviewRequests } = evaluation
    ? await supabase.from("assessment_reviews")
        .select("id,category,message,status,staff_response,created_at,updated_at")
        .eq("attempt_id", attemptId).eq("user_id", user.id).order("created_at", { ascending: false })
    : { data: [] };

  const { data: observations } = evaluation
    ? await supabase.from("dimension_observations")
        .select("dimension_id,evidence_level,observation,dimensions(name)")
        .eq("evaluation_id", evaluation.id).eq("user_id", user.id)
    : { data: [] };

  const { data: questions } = evaluation
    ? await supabase.from("assessment_questions").select("id,dimension_id")
        .eq("attempt_id", attemptId).eq("user_id", user.id)
    : { data: [] };
  const { data: answers } = evaluation
    ? await supabase.from("answers").select("id,assessment_question_id")
        .eq("attempt_id", attemptId).eq("user_id", user.id)
    : { data: [] };
  const { data: answerEvaluations } = answers?.length
    ? await supabase.from("answer_evaluations").select("answer_id,result")
        .in("answer_id", answers.map((answer) => answer.id)).eq("user_id", user.id)
        .eq("status", "succeeded").eq("is_current", true)
    : { data: [] };

  const resultByAnswer = new Map((answerEvaluations || []).map((item) => [item.answer_id, item.result as AnswerResult]));
  const answerByQuestion = new Map((answers || []).map((answer) => [answer.assessment_question_id, answer.id]));
  const evidenceByDimension = new Map((questions || []).map((question) => {
    const answerId = answerByQuestion.get(question.id);
    return [question.dimension_id, answerId ? resultByAnswer.get(answerId) : undefined] as const;
  }));

  const report = (evaluation?.report || null) as Report | null;
  const isWaiting = !report && ["submitted", "evaluating"].includes(attempt.status);
  const isFailed = attempt.status === "evaluation_failed";

  return (
    <main className="min-h-screen bg-mist text-ink">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
        <Link href="/dashboard" className="text-sm font-semibold text-violet">← Back to your workspace</Link>
        <span className="text-sm font-semibold tracking-tight">mindgate<span className="text-violet">.</span></span>
      </nav>
      <section className="mx-auto max-w-5xl px-6 pb-20 pt-8">
        <p className="text-xs font-semibold tracking-[.2em] text-violet">PERSONAL ASSESSMENT / RESULTS</p>
        <h1 className="mt-4 break-words text-3xl font-semibold tracking-[-.05em] sm:text-5xl">{report?.title || "Your assessment"}</h1>
        {report ? (
          <>
            <div className="mt-7 rounded-[1.7rem] bg-ink p-8 text-white sm:p-10">
              <p className="text-xs font-semibold tracking-[.18em] text-signal">YOUR OVERVIEW</p>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-white/85">{report.summary}</p>
              <p className="mt-6 text-xs text-white/45">Completed {evaluation?.completed_at ? new Date(evaluation.completed_at).toLocaleDateString() : ""}</p>
            </div>
            <section className="mt-10">
              <p className="text-xs font-semibold tracking-[.18em] text-violet">DIMENSION OBSERVATIONS</p>
              <h2 className="mt-2 text-2xl font-semibold">What your responses demonstrated</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {(observations || []).map((item) => {
                  const details = evidenceByDimension.get(item.dimension_id);
                  return (
                    <article key={item.dimension_id} className="rounded-3xl border border-ink/10 bg-white p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-semibold">{(item.dimensions as { name?: string } | null)?.name || "Dimension"}</h3><span className="rounded-full bg-mist px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink/55">Evidence: {item.evidence_level}</span></div>
                      <p className="mt-4 text-sm leading-7 text-ink/65">{item.observation}</p>
                      {!!details?.evidence?.length && <div className="mt-5 border-l-2 border-violet/30 pl-4"><p className="text-[10px] font-semibold tracking-[.14em] text-violet">FROM YOUR RESPONSE</p>{details.evidence.map((excerpt, index) => <blockquote key={index} className="mt-2 text-xs italic leading-6 text-ink/60">“{excerpt}”</blockquote>)}</div>}
                      {details?.uncertainty && <p className="mt-4 text-[11px] leading-5 text-ink/45"><strong>Uncertainty:</strong> {details.uncertainty}</p>}
                    </article>
                  );
                })}
              </div>
            </section>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <section className="rounded-3xl border border-ink/10 bg-white p-7"><p className="text-xs font-semibold tracking-[.16em] text-violet">STRENGTHS TO BUILD ON</p><ul className="mt-5 space-y-3">{(report.strengths || []).map((item, index) => <li key={index} className="text-sm leading-6 text-ink/70">• {item}</li>)}</ul></section>
              <section className="rounded-3xl border border-ink/10 bg-white p-7"><p className="text-xs font-semibold tracking-[.16em] text-violet">AREAS TO DEVELOP</p><ul className="mt-5 space-y-3">{(report.development_opportunities || []).map((item, index) => <li key={index} className="text-sm leading-6 text-ink/70">• {item}</li>)}</ul></section>
            </div>
            <section className="mt-4 rounded-3xl border border-ink/10 bg-white p-7"><p className="text-xs font-semibold tracking-[.16em] text-violet">SUGGESTED NEXT STEPS</p><ul className="mt-5 space-y-3">{(report.recommendations || []).map((item, index) => <li key={index} className="text-sm leading-7 text-ink/70">{index + 1}. {item}</li>)}</ul></section>
            <section className="mt-4 rounded-3xl bg-violet/8 p-7"><p className="text-xs font-semibold tracking-[.16em] text-violet">IMPORTANT CONTEXT</p><ul className="mt-4 space-y-2">{(report.limitations || []).map((item, index) => <li key={index} className="text-xs leading-6 text-ink/60">• {item}</li>)}</ul></section>
          </>
        ) : (
          <div className="mt-8 rounded-3xl border border-ink/10 bg-white p-8">
            <h2 className="text-xl font-semibold">{isFailed ? "Your report needs another review" : isWaiting ? "Your responses are being evaluated" : "Your report is not available yet"}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/60">{isFailed ? "The evaluation did not complete successfully. Your submitted responses remain saved; an administrator can review the processing issue." : "Your five responses are processed separately before the combined report is assembled. This page will display the report once all required evaluations are complete."}</p>
            <Link href="/dashboard" className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">Return to dashboard</Link>
          </div>
        )}
        {evaluation && <AssessmentReviewPanel attemptId={attemptId} evaluationId={evaluation.id} initialReviews={(reviewRequests || []) as Array<{ id: string; category: string; message: string; status: string; staff_response: string | null; created_at: string; updated_at: string }>} />}
        <div className="mt-10"><FeedbackForm source="assessment_results" /></div>
      </section>
    </main>
  );
}
