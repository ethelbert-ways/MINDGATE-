import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createUserNotification } from "@/lib/notifications";

const statuses = new Set(["submitted", "in_review", "needs_information", "resolved", "closed"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ reviewId: string }> }) {
  const { reviewId } = await params;
  if (!uuidPattern.test(reviewId)) return NextResponse.json({ error: "Invalid review reference." }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { data: staff } = await supabase.rpc("is_mindgate_staff");
  if (!staff) return NextResponse.json({ error: "Staff access required." }, { status: 403 });

  let body: { status?: unknown; staffResponse?: unknown; internalNote?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const status = typeof body.status === "string" ? body.status : "";
  const staffResponse = typeof body.staffResponse === "string" ? body.staffResponse.trim() : "";
  const internalNote = typeof body.internalNote === "string" ? body.internalNote.trim() : "";
  if (!statuses.has(status)) return NextResponse.json({ error: "Choose a valid review status." }, { status: 400 });
  if (staffResponse.length > 4000 || internalNote.length > 4000) return NextResponse.json({ error: "Responses must be 4,000 characters or fewer." }, { status: 400 });
  if (status === "needs_information" && staffResponse.length < 10) return NextResponse.json({ error: "Add a clear message explaining what information is needed." }, { status: 400 });
  if (status === "resolved" && staffResponse.length < 10) return NextResponse.json({ error: "Add a user-visible resolution before resolving this request." }, { status: 400 });

  const { data: existing, error: readError } = await supabase.from("assessment_reviews")
    .select("id,status,staff_response,user_id,attempt_id").eq("id", reviewId).maybeSingle();
  if (readError || !existing) return NextResponse.json({ error: "Review request not found." }, { status: 404 });

  const { error: updateError } = await supabase.from("assessment_reviews").update({
    status,
    staff_response: staffResponse || null,
    updated_at: new Date().toISOString(),
    resolved_at: status === "resolved" || status === "closed" ? new Date().toISOString() : null
  }).eq("id", reviewId);
  if (updateError) {
    console.error("MindGate assessment review update failed:", updateError.code, updateError.message);
    return NextResponse.json({ error: "Unable to update this review request." }, { status: 500 });
  }

  if (existing.status !== status || (existing.staff_response || "") !== (staffResponse || "")) {
    await createUserNotification({userId:existing.user_id,type:"review_update",
      title:status==="resolved"?"Your assessment review is ready":"Your assessment review was updated",
      body:status==="needs_information"?"The MindGate team has asked for more information about your review.":status==="resolved"?"The MindGate team has completed its review. Open your report to read the response.":"Your review request status or response has changed.",
      href:"/dashboard/assessment/"+existing.attempt_id+"/results",
      dedupeKey:"review-update:"+reviewId+":"+status+":"+(staffResponse||"").slice(0,64),metadata:{review_id:reviewId,status}});
  }
  if (internalNote) {
    const { error: noteError } = await supabase.from("assessment_review_internal_notes").insert({
      review_id: reviewId, staff_user_id: user.id, note: internalNote
    });
    if (noteError) {
      console.error("MindGate internal review note failed:", noteError.code, noteError.message);
      return NextResponse.json({ error: "The review was updated, but the internal note could not be saved." }, { status: 500 });
    }
  }
  return NextResponse.json({ success: true });
}
