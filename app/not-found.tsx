import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <><SiteHeader /><main className="shell dashboard-shell"><div className="panel empty-state">
    <h1>Halaman tidak ditemukan</h1><p>Periksa lagi tautan yang Anda buka.</p><Button asChild><Link href="/">Kembali ke beranda</Link></Button>
  </div></main></>;
}
