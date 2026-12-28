import Link from "next/link";
import { ArrowLeft, ArrowRight, ReceiptText, type LucideIcon } from "lucide-react";
import { rupiah } from "@/lib/utils";

export function Metrics({ items }: { items: [string, number | null, LucideIcon][] }) {
  return <dl className="desk-metrics">
    {items.map(([name, count, Icon]) => <div key={name}>
      <dt><Icon size={17} strokeWidth={1.7} />{name}</dt>
      <dd>{count?.toLocaleString("id-ID") ?? "—"}</dd>
    </div>)}
  </dl>;
}

export function shortDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
}

export const pageSize = 20;
export function Pagination({ path, page, total }: { path: string; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1 && page === 1) return null;
  return <nav className="desk-pages" aria-label="Halaman">
    {page > 1 && <Link href={path + "&page=" + Math.min(page - 1, pages)}><ArrowLeft size={15}/> Sebelumnya</Link>}
    <span>{page} / {pages}</span>
    {page < pages && <Link href={path + "&page=" + (page + 1)}>Berikutnya <ArrowRight size={15}/></Link>}
  </nav>;
}

export const paymentFields = "merchant_order_id,invitation_id,amount,status,created_at,payment_method,invitations(slug)";
type Payment = { merchant_order_id: string; invitation_id: string; payment_method: string; status: string; amount: number; created_at: string; invitations: { slug: string } | null };
const methods: Record<string, string> = { BC: "BCA", M2: "Mandiri", I1: "BNI", BR: "BRI", NQ: "QRIS" };
const statuses: Record<string, string> = { paid: "Lunas", pending: "Menunggu", failed: "Gagal" };

export function Payments({ rows, buyer = false }: { rows: Payment[]; buyer?: boolean }) {
  if (!rows.length) return <div className="desk-empty"><ReceiptText size={25} /><h2>Belum ada pembayaran</h2>
    {buyer && <p>Riwayat akan muncul setelah Anda membuat tagihan.</p>}</div>;
  return <div className="desk-list">
    {rows.map(row => <div key={row.merchant_order_id} className="desk-row">
      <div className="desk-info"><strong>{row.invitations ? "/" + row.invitations.slug : row.merchant_order_id}</strong>
        <p>{shortDate(row.created_at)} · {methods[row.payment_method] ?? row.payment_method}</p>
        {row.invitations && <small>{row.merchant_order_id}</small>}</div>
      <div className="desk-amount"><strong>{rupiah(row.amount)}</strong>
        {buyer && row.status === "pending" ? <Link className="text-link" href={"/dashboard/" + row.invitation_id + "/checkout"}>Cek pembayaran</Link>
          : <span className={"status-chip " + row.status}>{statuses[row.status] ?? row.status}</span>}</div>
    </div>)}
  </div>;
}
export type { Payment };
