import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient, serviceClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import type { Invitation } from "@/lib/invitations";

export function safeReturn(value?: string | null) {
  return value && /^\/dashboard(?:$|[/?])/.test(value) && !value.includes("\\") ? value : "/dashboard";
}

export const readAccount = cache(async () => {
  if (!supabaseConfigured) redirect("/login");
  const client = await serverClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  return { client, userId: user.id, email: user.email, isAdmin: user.app_metadata.sejoli_role === "admin" };
});

export async function requireCreator(next = "/dashboard") {
  const account = await readAccount();
  if (!account) redirect("/login?next=" + encodeURIComponent(safeReturn(next)));
  if (account.isAdmin) redirect("/dashboard/admin");
  return account;
}

export async function requireAdmin() {
  const account = await readAccount();
  if (!account) redirect("/login?next=%2Fdashboard%2Fadmin");
  if (!account.isAdmin) redirect("/dashboard");
  return { admin: serviceClient(), email: account.email };
}

export async function ownedInvitation(id: string) {
  const { client, userId } = await requireCreator("/dashboard/" + id + "/edit");
  const { data, error } = await client.from("invitations").select("*").eq("id", id).eq("user_id", userId).maybeSingle<Invitation>();
  if (error && error.code !== "22P02") throw error;
  return { client, userId, invitation: data };
}
