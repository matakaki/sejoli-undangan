import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Eye, Globe, Mail, MailCheck, Pencil, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Metrics, Payments, Pagination, pageSize, paymentFields, type Payment } from "@/components/dashboard-summary";
import { requireCreator } from "@/lib/creator";
import { readContent, statusLabels, type Invitation, type Theme } from "@/lib/invitations";
import { rupiah } from "@/lib/utils";
import { z } from "zod";

export const metadata = { title: "Dashboard pembeli" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  const { client, userId } = await requireCreator();
  const query = await searchParams;
  if (query.tab === "pembayaran") {
    const page = z.coerce.number().int().min(1).max(100000).catch(1).parse(query.page);
    const payments = await client.from("transactions").select(paymentFields, { count: "exact" })
      .order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1).returns<Payment[]>();
    if (payments.error) return <p role="alert">Riwayat pembayaran gagal dimuat. Silakan muat ulang.</p>;
    return <div className="desk desk-narrow">
      <h1>Riwayat pembayaran</h1>
      <Payments rows={payments.data} buyer />
      <Pagination path="/dashboard?tab=pembayaran" page={page} total={payments.count ?? 0} />
    </div>;
  }
  const [invitations, guests, replies, themes] = await Promise.all([
    client.from("invitations").select("*").eq("user_id", userId)
      .order("created_at", { ascending: false }).returns<Invitation[]>(),
    client.from("guests").select("id", { count: "exact", head: true }),
    client.from("rsvps").select("id", { count: "exact", head: true }),
    client.from("themes").select("id,name,slug,thumbnail_url,price").eq("is_active", true).order("name").returns<Theme[]>(),
  ]);
  if (invitations.error || guests.error || replies.error || themes.error) {
    return <p role="alert">Data undangan gagal dimuat. Silakan muat ulang.</p>;
  }
  const data = invitations.data;
  const catalog = new Map(themes.data.map(theme => [theme.id, theme]));
  if (!data.length) {
    const picks = ["minimalist-clean", "prambanan", "floral-modern"];
    const featured = [...themes.data].sort((a,b) => {
      const rank = (theme: Theme) => picks.includes(theme.slug) ? picks.indexOf(theme.slug) : picks.length;
      return rank(a) - rank(b);
    }).slice(0, 3);
    return <div className="desk">
      <div className="desk-heading"><div><h1>Undangan pertama Anda</h1>
        <p>Pilih tema untuk mulai menulis undangan. Anda bisa menggantinya di editor.</p></div>
        <Button asChild><Link href="/design">Semua tema <ArrowRight size={16}/></Link></Button>
      </div>
      <div className="desk-picks">{featured.map(theme => <article key={theme.id}>
        <Link href={"/demo/" + theme.slug} aria-label={"Pratinjau " + theme.name}>
          <Image src={theme.thumbnail_url} alt="" width={420} height={340} />
        </Link>
        <h2>{theme.name}</h2><p>{rupiah(theme.price)}</p>
        <div className="card-actions"><Button asChild variant="outline"><Link href={"/dashboard/new?theme=" + theme.slug}>Pilih tema</Link></Button>
          <Link href={"/demo/" + theme.slug}><Eye size={16}/> Pratinjau</Link></div>
      </article>)}</div>
    </div>;
  }
  return <div className="desk">
    <div className="desk-heading"><h1>Undangan saya</h1>
      <Button asChild><Link href="/design"><Plus size={17}/> Buat undangan</Link></Button>
    </div>
    <Metrics items={[["Undangan", data.length, Mail], ["Aktif", data.filter(i => i.status === "active").length, Globe],
      ["Tamu terdaftar", guests.count, Users], ["Respons RSVP", replies.count, MailCheck]]} />
    <div className="desk-invites">{data.map(invitation => {
      const content = readContent(invitation.content_json);
      const label = [content.bride.name, content.groom.name].filter(Boolean).join(" & ") || "Undangan baru";
      const theme = catalog.get(invitation.theme_id);
      const base = "/dashboard/" + invitation.id;
      const active = invitation.status === "active";
      return <article key={invitation.id}>
        <Image src={theme?.thumbnail_url || "/themes/hero.webp"} alt="" width={155} height={166} />
        <div className="desk-info">
          <div className="flex flex-wrap items-center gap-2"><span className={"status-chip " + invitation.status}>{statusLabels[invitation.status]}</span>
            <small>{theme?.name}</small></div>
          <h2>{label}</h2><Link className="desk-preview" href={"/" + invitation.slug}>/{invitation.slug} <Eye size={15}/></Link>
        </div>
        <div className="card-actions">
          <Button asChild size="sm" variant={invitation.status === "draft" ? "default" : "outline"}><Link href={base + "/edit"}><Pencil size={15}/> Edit</Link></Button>
          <Button asChild size="sm" variant={active ? "default" : "outline"}><Link href={base + "/guests"}><Users size={15}/> Kelola tamu</Link></Button>
          {!active && <Button asChild size="sm" variant={invitation.status === "draft" ? "outline" : "default"}>
            <Link href={base + "/checkout"}>{invitation.status === "pending_payment" ? "Cek pembayaran" : "Bayar"}</Link></Button>}
        </div>
      </article>;
    })}</div>
  </div>;
}
