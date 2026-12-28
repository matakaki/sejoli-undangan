import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { GuestManager } from "@/components/guest-manager";
import { ownedInvitation } from "@/lib/creator";
import type { GuestRow, RsvpRow } from "@/lib/guests";
import { appUrl } from "@/lib/utils";

async function listRows<T>(client: SupabaseClient, table: "guests" | "rsvps", id: string, columns: string) {
  const rows: T[] = [];
  const pageSize = 500;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client.from(table).select(columns).eq("invitation_id", id)
      .order("created_at", { ascending: false }).order("id").range(from, from + pageSize - 1).returns<T[]>();
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export default async function GuestsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client, invitation } = await ownedInvitation(id);
  if (!invitation) notFound();
  const [guests, rsvps] = await Promise.all([
    listRows<GuestRow>(client, "guests", id, "id,name,phone_number,wa_sent_status"),
    listRows<RsvpRow>(client, "rsvps", id, "id,guest_name,attendance,guest_count,message,created_at"),
  ]);
  return <>
    <Link href="/dashboard" className="back-link"><ArrowLeft size={16} /> Undangan Saya</Link>
    <div className="page-heading"><div><h1>Kelola Tamu</h1><p>Siapkan undangan WhatsApp dan pantau konfirmasi kehadiran.</p></div></div>
    <GuestManager invitationId={id} slug={invitation.slug} baseUrl={appUrl()} active={invitation.status === "active"} guests={guests} rsvps={rsvps} />
  </>;
}
