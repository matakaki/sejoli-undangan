import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeRenderer } from "@/components/themes";
import { RsvpForm, type Wish } from "@/components/rsvp-form";
import { readContent, slugSchema, type Invitation } from "@/lib/invitations";
import { signPhotos } from "@/lib/photos";
import { serverClient, serviceClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

type PublicInvitation = Invitation & { themes: { slug: string } | null };

export default async function PublicInvitationPage({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ to?: string | string[] }>;
}) {
  const [{ slug }, { to }] = await Promise.all([params, searchParams]);
  if (!supabaseConfigured || !slugSchema.safeParse(slug).success) notFound();
  const db = serviceClient();
  const { data: invite, error } = await db.from("invitations").select("*,themes(slug)")
    .eq("slug", slug).maybeSingle<PublicInvitation>();
  if (error) throw error;
  if (!invite) notFound();

  const active = invite.status === "active";
  if (!active) {
    const client = await serverClient();
    const { data } = await client.auth.getClaims();
    if (data?.claims.sub !== invite.user_id) notFound();
  }

  const guest = typeof to === "string" ? to.trim().slice(0, 100) : "";
  const content = readContent(invite.content_json);
  const [photos, wishes] = await Promise.all([
    signPhotos(db, content.gallery, invite.user_id),
    active ? db.from("rsvps").select("id,guest_name,message").eq("invitation_id", invite.id)
      .neq("message", "").order("created_at", { ascending: false }).limit(50).returns<Wish[]>() : null,
  ]);
  if (wishes?.error) throw wishes.error;
  return <main className="public-shell max-w-[480px]">
    {!active && <div className="preview-banner"><Link href={"/dashboard/" + invite.id + "/edit"} className="nav-icon"><ArrowLeft size={16} /> Editor</Link><span>Pratinjau privat</span></div>}
    <ThemeRenderer theme={invite.themes?.slug ?? ""} content_json={content} guestName={guest}
      photos={content.gallery.map((path) => photos[path]).filter(Boolean)}>
      {active && <RsvpForm slug={slug} guestName={guest} initialWishes={wishes?.data ?? []} />}
    </ThemeRenderer>
  </main>;
}
