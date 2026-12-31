import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) {
    return NextResponse.json({ error: "Invalid job identifier." }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { data: allowed, error: accessError } = await supabase.rpc("is_mindgate_admin");
  if (accessError || !allowed) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const { data, error } = await supabase.rpc("admin_retry_background_job", { p_job_id: jobId });
  if (error) return NextResponse.json({ error: "Unable to queue this job for retry." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "This job is no longer eligible for retry." }, { status: 409 });
  return NextResponse.json({ success: true });
}
