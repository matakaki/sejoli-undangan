import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Brand() {
  return <Link className="brand" href="/" aria-label="Sejoli beranda">Sejoli</Link>;
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Menu utama">
          <Link href="/design">Koleksi tema</Link>
          <Link href="/#cara-kerja">Cara kerja</Link>
          <Link href="/#pertanyaan">Tanya jawab</Link>
        </nav>
        <div className="header-actions">
          <Link className="login-link" href="/login">Masuk</Link>
          <Button asChild size="sm"><Link href="/daftar">Buat undangan</Link></Button>
        </div>
      </div>
    </header>
  );
}
