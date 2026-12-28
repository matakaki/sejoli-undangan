import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { Checkout } from "@/components/checkout";
import { Button } from "@/components/ui/button";
import { ownedInvitation } from "@/lib/creator";
import { canPublish, readContent } from "@/lib/invitations";
import { paymentView } from "@/lib/payments";
import type { Payment } from "@/lib/payment-types";
import { sandboxMode } from "@/lib/duitku";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { invitation, client } = await ownedInvitation(id);
  if (!invitation) notFound();
  const edit = "/dashboard/" + id + "/edit";
  if (invitation.status === "active") return <section className="panel empty-state">
    <div className="icon-tile"><CheckCircle2 size={24} /></div>
    <h1>Undangan sudah aktif</h1><p>Tautan undangan sudah bisa dibagikan kepada tamu.</p>
    <div className="card-actions justify-center"><Button asChild><Link href={"/" + invitation.slug}>Buka undangan <ExternalLink size={16} /></Link></Button>
      <Button asChild variant="outline"><Link href={"/dashboard/" + id + "/guests"}>Kelola tamu</Link></Button></div>
  </section>;

  const [catalog, current] = await Promise.all([
    client.from("themes").select("name,price,is_active").eq("id", invitation.theme_id).single(),
    client.from("transactions").select("*").eq("invitation_id", id).eq("status", "pending").maybeSingle<Payment>(),
  ]);
  if (catalog.error) throw catalog.error;
  if (current.error) throw current.error;
  const ready = canPublish(readContent(invitation.content_json)) && catalog.data.is_active;
  return <>
    <Link className="back-link" href={edit}><ArrowLeft size={17} /> Kembali ke editor</Link>
    <div className="page-heading"><div><h1>Pembayaran</h1><p>Aktifkan undangan agar tautannya dapat dibuka tamu.</p></div>
      {sandboxMode && <span className="status-chip pending_payment">Duitku Sandbox</span>}</div>
    {ready || current.data ?
      <Checkout invitationId={id} themeName={catalog.data.name} price={catalog.data.price} initial={current.data ? await paymentView(current.data) : null} /> :
      <div className="panel empty-state"><h2>Undangan belum siap dibayar</h2>
        <p>Lengkapi data acara dan pastikan tema masih tersedia.</p>
        <Button asChild><Link href={edit}>Buka editor</Link></Button>
      </div>}
  </>;
}
