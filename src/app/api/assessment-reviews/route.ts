import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const categories = new Set(["accuracy", "missing_context", "technical_issue", "other"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to request a review." }, { status: 401 });
  if (!user.email_confirmed_at) return NextResponse.json({ error: "Verify your email before requesting a review." }, { status: 403 });

  let body: { attemptId?: unknown; evaluationId?: unknown; category?: unknown; message?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid review request." }, { status: 400 }); }

  const attemptId = typeof body.attemptId === "string" ? body.attemptId : "";
  const evaluationId = typeof body.evaluationId === "string" ? body.evaluationId : "";
  const category = typeof body.category === "string" ? body.category : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!uuidPattern.test(attemptId) || !uuidPattern.test(evaluationId)) return NextResponse.json({ error: "Assessment reference is invalid." }, { status: 400 });
  if (!categories.has(category)) return NextResponse.json({ error: "Choose a valid review reason." }, { status: 400 });
  if (message.length < 20 || message.length > 4000) return NextResponse.json({ error: "Please provide between 20 and 4,000 characters." }, { status: 400 });

  const { data: review, error } = await supabase.from("assessment_reviews").insert({
    user_id: user.id, attempt_id: attemptId, evaluation_id: evaluationId, category, message
  }).select("id,status,created_at").single();

  if (error || !review) {
    if (error?.code === "23505") return NextResponse.json({ error: "A review request for this assessment is already open." }, { status: 409 });
    console.error("MindGate assessment review creation failed:", error?.code, error?.message);
    return NextResponse.json({ error: "We could not submit your review request. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ success: true, review });
}
