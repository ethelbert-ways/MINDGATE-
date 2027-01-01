import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AssessmentWorkspace } from "@/components/assessment-workspace";

export default async function AssessmentPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: attempt } = await supabase
    .from("assessment_attempts")
    .select("id,status")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!attempt) redirect("/dashboard");
  if (attempt.status !== "draft") redirect("/dashboard");

  const [{ data: questionRows }, { data: answerRows }] = await Promise.all([
    supabase.from("assessment_questions").select("id,position,dimension_name,question_text").eq("attempt_id", attemptId).eq("user_id", user.id).order("position"),
    supabase.from("answers").select("assessment_question_id,draft_text").eq("attempt_id", attemptId).eq("user_id", user.id)
  ]);

  if (!questionRows || questionRows.length !== 5) redirect("/dashboard");

  const answers = new Map((answerRows || []).map((answer) => [answer.assessment_question_id, answer.draft_text]));
  const questions = questionRows.map((question) => ({
    ...question,
    draft_text: answers.get(question.id) || ""
  }));

  return <main className="min-h-screen overflow-x-clip bg-mist text-ink"><AssessmentWorkspace attemptId={attemptId} questions={questions} /></main>;
}
