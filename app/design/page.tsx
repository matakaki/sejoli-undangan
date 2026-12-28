import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand, SiteHeader } from "@/components/site-header";
import { ThemeCatalog } from "@/components/theme-catalog";
import { themeCatalog, type Theme } from "@/lib/invitations";
import { supabaseConfigured } from "@/lib/supabase/config";
import { serverClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Katalog Desain Undangan Digital — Sejoli",
  description:
    "Jelajahi seluruh koleksi tema undangan pernikahan digital: Adat, Minimalis, Floral, Luxury, Islami, Vintage, Dark & Moody, Unik/Game, Sinematik, dan Karakter 3D.",
};

export default async function DesignCatalogPage() {
  let themes = themeCatalog;
  if (supabaseConfigured) {
    const client = await serverClient();
    const { data, error } = await client
      .from("themes")
      .select("id,name,slug,thumbnail_url,price")
      .eq("is_active", true)
      .order("name")
      .returns<Theme[]>();
    if (!error && data && data.length > 0) {
      // Merge with static catalog so newly added themes appear even before migration 005 is run
      const bySlug = new Map(data.map((t) => [t.slug, t]));
      themes = themeCatalog.map((t) => bySlug.get(t.slug) ?? t);
    }
  }

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <SiteHeader />
      <main style={{ flex: 1 }}>
        <section className="shell design-hero">
          <h1>Katalog desain undangan</h1>
          <p>
            Pilih gaya yang paling sesuai dengan konsep pernikahan kalian — dari
            Adat Nusantara, Minimalis, Floral, Islami, Vintage, Luxury, hingga
            tema unik bergaya game. Klik tema mana saja untuk melihat pratinjau
            interaktifnya.
          </p>
        </section>
        <ThemeCatalog
          themes={themes}
          showSearch
          heading={`Semua desain (${themes.length})`}
        />
      </main>
      <footer className="site-footer">
        <div className="shell header-inner">
          <Brand />
          <Link href="/daftar">
            Mulai buat undangan <ArrowUpRight size={16} />
          </Link>
        </div>
      </footer>
    </div>
  );
}
