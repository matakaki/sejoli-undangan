import { LogOut } from "lucide-react";
import { DashboardNav } from "@/components/dashboard-nav";
import { readAccount } from "@/lib/creator";
import "./dashboard.css";
import { redirect } from "next/navigation";
import { Brand } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { serverClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const account = await readAccount();
  async function logout() {
    "use server";
    const client = await serverClient();
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw error;
    redirect("/login");
  }
  return <><header className="desk-header"><div className="shell desk-bar">
    <Brand />
    <DashboardNav admin={!!account?.isAdmin} />
    <div className="desk-account">
      <div><strong>{account?.isAdmin ? "Admin" : "Pembeli"}</strong><span title={account?.email}>{account?.email}</span></div>
      <form action={logout}><Button variant="ghost" size="sm" aria-label="Keluar" title="Keluar"><LogOut size={17} /></Button></form>
    </div>
  </div></header><main className="shell dashboard-shell">{children}</main></>;
}
