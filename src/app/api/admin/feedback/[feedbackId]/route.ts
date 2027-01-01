import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowedStatuses = new Set(["new", "in_review", "resolved"]);

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ feedbackId: string }> }) {
  const { feedbackId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(feedbackId)) {
    return NextResponse.json({ error: "Invalid feedback identifier." }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { data: staff } = await supabase.rpc("is_mindgate_staff");
  if (!staff) return NextResponse.json({ error: "Staff access required." }, { status: 403 });

  let body: { status?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const status = typeof body.status === "string" ? body.status : "";
  if (!allowedStatuses.has(status)) return NextResponse.json({ error: "Choose a valid status." }, { status: 400 });

  const { error } = await supabase.from("user_feedback").update({ status, updated_at: new Date().toISOString() }).eq("id", feedbackId);
  if (error) return NextResponse.json({ error: "Unable to update feedback status." }, { status: 500 });
  return NextResponse.json({ success: true });
}
