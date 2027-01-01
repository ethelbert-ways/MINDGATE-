import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const categories = new Set(["general", "bug", "assessment_correction", "suggestion", "other"]);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: "Please sign in before submitting feedback." }, { status: 401 });
  }
  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "Please verify your email address before submitting feedback." }, { status: 403 });
  }

  let body: { category?: unknown; rating?: unknown; message?: unknown; source?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid feedback submission." }, { status: 400 });
  }

  const category = typeof body.category === "string" ? body.category : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const source = body.source === "assessment_results" ? "assessment_results" : "landing";
  const rating = body.rating === null || body.rating === undefined || body.rating === ""
    ? null
    : Number(body.rating);

  if (!categories.has(category)) return NextResponse.json({ error: "Choose a valid feedback category." }, { status: 400 });
  if (message.length < 10 || message.length > 5000) return NextResponse.json({ error: "Feedback must be between 10 and 5,000 characters." }, { status: 400 });
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) return NextResponse.json({ error: "Choose a valid rating." }, { status: 400 });

  const { data: feedback, error } = await supabase.from("user_feedback").insert({
    user_id: user.id,
    user_email: user.email.toLowerCase(),
    category,
    rating,
    message,
    source
  }).select("id,created_at").single();

  if (error || !feedback) {
    console.error("MindGate feedback persistence failed:", error?.message || "No row returned");
    return NextResponse.json({ error: "We could not save your feedback. Please try again." }, { status: 500 });
  }

  let notificationSent = false;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.FEEDBACK_FROM_EMAIL;
  if (apiKey && from) {
    try {
      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: ["mikedavies0236@gmail.com"],
          reply_to: user.email,
          subject: `MindGate feedback: ${category.replaceAll("_", " ")}`,
          text: [
            "A new feedback submission was received in MindGate.",
            "",
            `From: ${user.email}`,
            `Category: ${category}`,
            `Rating: ${rating ?? "Not provided"}`,
            `Source: ${source}`,
            `Submitted: ${feedback.created_at}`,
            `Feedback ID: ${feedback.id}`,
            "",
            message,
            "",
            "Reply directly to this email to respond to the user."
          ].join("\n")
        })
      });
      notificationSent = emailResponse.ok;
      if (!emailResponse.ok) {
        const providerError = await emailResponse.text();
        console.error("MindGate feedback email delivery failed:", emailResponse.status, providerError.slice(0, 500));
      }
    } catch (mailError) {
      console.error("MindGate feedback email delivery error:", mailError);
    }
  }

  return NextResponse.json({ success: true, notificationSent, feedbackId: feedback.id });
}
