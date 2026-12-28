"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

const adminTabs = { ringkasan: "Ringkasan", akun: "Akun", tema: "Harga tema", pembayaran: "Pembayaran" };
const buyerTabs = { undangan: "Undangan saya", pembayaran: "Pembayaran" };

export function DashboardNav({ admin }: { admin: boolean }) {
  const tabs = admin ? adminTabs : buyerTabs;
  const first = Object.keys(tabs)[0];
  const tab = useSearchParams().get("tab");
  const current = tab && Object.hasOwn(tabs, tab) ? tab : first;
  const path = admin ? "/dashboard/admin" : "/dashboard";
  return <nav aria-label="Dashboard" className="desk-nav">
    {Object.entries(tabs).map(([key, name]) => <Link key={key}
      aria-current={key === current ? "page" : undefined}
      href={path + (key === first ? "" : "?tab=" + key)}>{name}</Link>)}
    {!admin && <Link href="/design">Koleksi tema <ArrowUpRight size={14} /></Link>}
  </nav>;
}
