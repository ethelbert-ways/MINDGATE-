import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const authError = request.nextUrl.searchParams.get("error");
  const next = request.nextUrl.searchParams.get("next") ?? "/dashboard";

  if (authError) {
    const target = next === "/reset-password" ? "/reset-password?error=link_invalid" : "/login?verification=failed";
    return NextResponse.redirect(new URL(target, request.nextUrl.origin));
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      return NextResponse.redirect(new URL(safeNext, request.nextUrl.origin));
    }
    const target = next === "/reset-password" ? "/reset-password?error=link_invalid" : "/login?verification=failed";
    return NextResponse.redirect(new URL(target, request.nextUrl.origin));
  }

  return NextResponse.redirect(new URL("/login?verification=failed", request.nextUrl.origin));
}
