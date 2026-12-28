import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Brand, SiteHeader } from "@/components/site-header";
import { ThemeCatalog } from "@/components/theme-catalog";
import { themeCatalog, type Theme } from "@/lib/invitations";
import { supabaseConfigured } from "@/lib/supabase/config";
import { serverClient } from "@/lib/supabase/server";

const questions = [
  ["Kapan saya perlu membayar?", "Kamu bisa mencoba tema dan menyimpan draf terlebih dahulu. Saat siap membagikannya, bayar satu kali sesuai harga tema melalui virtual account atau QRIS."],
  ["Apa yang masih bisa diubah setelah pembayaran?", "Kamu tetap bisa memperbarui nama, waktu, lokasi, foto, dan rekening. Tema dan alamat undangan dikunci sejak tagihan dibuat."],
  ["Apakah tamu perlu membuat akun?", "Tamu cukup membuka tautan dari WhatsApp untuk melihat lokasi, mengisi jumlah orang yang hadir, dan menulis ucapan."],
];

export default async function Home() {
  let themes = themeCatalog;
  if (supabaseConfigured) {
    const client = await serverClient();
    const { data, error } = await client.from("themes").select("id,name,slug,thumbnail_url,price")
      .eq("is_active", true).order("name").returns<Theme[]>();
    if (!error && data && data.length > 0) {
      const bySlug = new Map(data.map((t) => [t.slug, t]));
      themes = themeCatalog.map((t) => bySlug.get(t.slug) ?? t);
    }
  }

  return (
    <div className="studio">
      <SiteHeader />
      <main>
        <section className="hero">
          <Image src="/themes/sejoli.webp" alt="Pasangan pengantin Jawa di taman" preload fill sizes="100vw" unoptimized />
          <div className="shell">
            <h1>Undangan pernikahan<br /><em>yang terasa personal.</em></h1>
            <p>Pilih desain, tambahkan foto kalian, lalu kirim undangan dengan nama setiap tamu lewat WhatsApp.</p>
            <Link className="hero-link" href="#tema">Lihat koleksi tema <ArrowDown size={17} /></Link>
          </div>
        </section>
        <ThemeCatalog themes={themes} />
        <section id="cara-kerja" className="guide">
          <div className="shell">
            <div className="guide-image">
              <Image src="/themes/hero.webp" alt="Pengantin di antara bunga putih" fill sizes="(max-width:760px) 100vw, 48vw" />
            </div>
            <div>
              <h2>Cara membuat undangan</h2>
              <ol>
                <li><h3>Pilih tema</h3><p>Buka contoh undangan untuk melihat tampilan yang akan diterima tamu. Pilih tema yang kamu suka, lalu masuk atau daftar.</p></li>
                <li><h3>Lengkapi detail pernikahan</h3><p>Masukkan nama kalian, jadwal, dan lokasi acara. Tambahkan hingga enam foto sambil melihat hasilnya di pratinjau.</p></li>
                <li><h3>Kirim ke tamu</h3><p>Setelah pembayaran dikonfirmasi, tempel daftar nama tamu. Sejoli membuat tautan untuk masing-masing tamu dan merekap jawaban mereka.</p></li>
              </ol>
            </div>
          </div>
        </section>
        <section id="pertanyaan" className="shell questions">
          <h2>Tanya jawab</h2>
          <div>{questions.map(([question, answer]) => (
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>
          ))}</div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="shell header-inner">
          <Brand />
          <Link href="#tema">Koleksi tema <ArrowUpRight size={16} /></Link>
        </div>
      </footer>
    </div>
  );
}
