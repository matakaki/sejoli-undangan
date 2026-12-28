import { NextResponse } from "next/server";
import { safeReturn } from "@/lib/creator";
import { serverClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/utils";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const next = safeReturn(params.get("next"));
  if (code) {
    const client = await serverClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, appUrl()));
  }
  return NextResponse.redirect(new URL("/login?error=callback", appUrl()));
}
