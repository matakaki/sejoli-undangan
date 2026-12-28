import { isTradition } from "@/components/themes/nusantara/styles";
import { isCinematic } from "@/lib/cinematic";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeRenderer } from "@/components/themes";
import { RsvpForm, type Wish } from "@/components/rsvp-form";
import { sampleContent, themeCatalog } from "@/lib/invitations";

const sampleWishes: Wish[] = [
  { id: "demo-1", guest_name: "Dinda", message: "Del, akhirnya hari yang kita obrolin dari zaman kuliah tiba juga! Bahagia selalu ya, kamu dan Rahadian." },
  { id: "demo-2", guest_name: "Om Arif dan Tante Rini", message: "Selamat menempuh hidup baru, Adeline dan Rahadian. Semoga rumah kalian selalu penuh tawa dan doa." },
  { id: "demo-3", guest_name: "Bagas", message: "Dari teman satu meja di kantor sampai jadi saksi hari bahagiamu. Sampai ketemu di Cianjur, Dian!" },
];

export default async function Demo({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  const current = themeCatalog.find((item) => item.slug === theme);
  if (!current) notFound();
  return <main className="public-shell">
    <div className="preview-banner"><Link href="/#tema" aria-label="Kembali ke katalog"><ArrowLeft size={19} /></Link>
      <span>Pratinjau tema</span><Button size="sm" asChild><Link href={"/dashboard/new?theme=" + theme}>Pilih Tema <ArrowRight size={15} /></Link></Button></div>
    <ThemeRenderer theme={theme} content_json={sampleContent} guestName="Tamu Undangan" demo
      photos={isTradition(theme) ? ["/themes/hero.webp"] : isCinematic(theme)
        ? ["/themes/javanese.webp", "/themes/hero.webp", "/themes/minimalist.webp"]
        : [current.thumbnail_url]}>
      <RsvpForm slug={null} guestName="" initialWishes={sampleWishes} />
    </ThemeRenderer>
  </main>;
}

