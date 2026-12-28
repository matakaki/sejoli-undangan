import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import Image from "next/image";
import { ArrowRight, Globe, Images, Mail, Users } from "lucide-react";
import { ThemePrices } from "@/components/theme-prices";
import { Metrics, Payments, shortDate, Pagination, pageSize, paymentFields, type Payment } from "@/components/dashboard-summary";
import { requireAdmin } from "@/lib/creator";
import { statusLabels, type InvitationStatus } from "@/lib/invitations";

export const metadata = { title: "Dashboard admin" };

async function savePrice(form: FormData) {
  "use server";
  const { admin } = await requireAdmin();
  const fields = z.object({
    id: z.uuid(),
    previous: z.coerce.number().int().positive(),
    price: z.coerce.number().int().min(1).max(2147483647),
  }).safeParse(Object.fromEntries(form));
  if (!fields.success) redirect("/dashboard/admin?tab=tema&result=invalid");
  const { id, price, previous } = fields.data;
  const { data, error } = await admin.from("themes").update({ price }).eq("id", id)
    .eq("price", previous).select("id").maybeSingle();
  if (error || !data) redirect("/dashboard/admin?tab=tema&result=failed");
  revalidatePath("/");
  revalidatePath("/dashboard/admin");
  redirect("/dashboard/admin?tab=tema&result=saved");
}

const notices: Record<string, string> = {
  invalid: "Masukkan nominal rupiah yang valid.",
  failed: "Perubahan belum tersimpan. Periksa harga terbaru sebelum mencoba kembali.",
  saved: "Harga tema berhasil disimpan.",
};

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<{ tab?: string; page?: string; result?: string }>;
}) {
  const { admin } = await requireAdmin();
  const { tab, result, page: rawPage } = await searchParams;
  const page = z.coerce.number().int().min(1).max(100000).catch(1).parse(rawPage);
  const failure = <p role="alert">Data admin belum dapat dimuat. Silakan muat ulang halaman.</p>;
  const catalog = admin.from("themes").select("id,name,slug,thumbnail_url,price,is_active").order("name");
  const transactions = admin.from("transactions").select(paymentFields, { count: "exact" }).order("created_at", { ascending: false });
  const orders = admin.from("invitations").select("slug,status,created_at,theme_id", { count: "exact" })
    .order("created_at", { ascending: false });

  if (tab === "tema") {
    const themes = await catalog;
    if (themes.error) return failure;
    return <div className="desk desk-narrow">
      <h1>Harga tema</h1><p>Perubahan harga hanya berlaku untuk tagihan baru.</p>
      {result && Object.hasOwn(notices, result) && <p className={"notice mt-4 " + (result === "saved" ? "" : "error")} role="status">{notices[result]}</p>}
      <ThemePrices themes={themes.data} save={savePrice} />
    </div>;
  }
  if (tab === "akun") {
    const accounts = await admin.auth.admin.listUsers({ page, perPage: pageSize });
    if (accounts.error) return failure;
    return <div className="desk desk-narrow">
      <h1>Akun terdaftar</h1>
      <div className="desk-list">{accounts.data.users.map(user => <div key={user.id} className="desk-row">
        <div className="desk-info"><strong>{user.email || user.id}</strong>
          <p>{shortDate(user.created_at)} · {user.email_confirmed_at ? "Terverifikasi" : "Belum terverifikasi"}</p></div>
        <span className="status-chip">{user.app_metadata.sejoli_role === "admin" ? "Admin" : "Pembeli"}</span>
      </div>)}</div>
      <Pagination path="/dashboard/admin?tab=akun" page={page} total={accounts.data.total}/>
    </div>;
  }
  const from = (page - 1) * pageSize;
  if (tab === "pembayaran") {
    const payments = await transactions.range(from, from + pageSize - 1).returns<Payment[]>();
    if (payments.error) return failure;
    return <div className="desk desk-narrow">
      <h1>Riwayat pembayaran</h1>
      <Payments rows={payments.data} />
      <Pagination path="/dashboard/admin?tab=pembayaran" page={page} total={payments.count ?? 0}/>
    </div>;
  }
  const [accounts, invitations, active, payments, themes] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1 }),
    orders.range(from, from + pageSize - 1),
    admin.from("invitations").select("id", { head: true, count: "exact" }).eq("status", "active"),
    transactions.limit(5).returns<Payment[]>(),
    catalog,
  ]);
  if (accounts.error || invitations.error || active.error || payments.error || themes.error) return failure;
  const byId = new Map(themes.data.map(theme => [theme.id, theme]));
  return <div className="desk">
    <h1>Ringkasan admin</h1>
    <Metrics items={[["Akun terdaftar", accounts.data.total, Users], ["Undangan", invitations.count, Mail],
      ["Undangan aktif", active.count, Globe], ["Tema aktif", themes.data.filter(t => t.is_active).length, Images]]} />
    <div className="desk-columns">
      <section><h2>Undangan terbaru</h2>
        {!invitations.data.length && <div className="desk-empty"><Mail size={25}/><p>Belum ada undangan.</p></div>}
        <div className="desk-list">{invitations.data.map(item => {
          const theme = byId.get(item.theme_id);
          return <div key={item.slug} className="desk-row">
            {theme && <Image src={theme.thumbnail_url} alt="" width={46} height={54}/>}
            <div className="desk-info">
              {item.status === "active" ? <Link href={"/" + item.slug}>/{item.slug}</Link> : <strong>/{item.slug}</strong>}
              <p>{theme?.name} · {shortDate(item.created_at)}</p>
            </div>
            <span className={"status-chip " + item.status}>{statusLabels[item.status as InvitationStatus]}</span>
          </div>;
        })}</div>
        <Pagination path="/dashboard/admin?tab=ringkasan" page={page} total={invitations.count ?? 0}/>
      </section>
      <section><div className="desk-subhead"><h2>Pembayaran terbaru</h2>
        <Link href="/dashboard/admin?tab=pembayaran">Semua <ArrowRight size={15}/></Link></div>
        <Payments rows={payments.data}/>
      </section>
    </div>
  </div>;
}
