import { notFound } from "next/navigation";
import { InvitationEditor } from "@/components/invitation-editor";
import { ownedInvitation } from "@/lib/creator";
import { readContent, type Theme } from "@/lib/invitations";
import { signPhotos } from "@/lib/photos";

export default async function EditInvitation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { invitation, client, userId } = await ownedInvitation(id);
  if (!invitation) notFound();
  const content = readContent(invitation.content_json);
  const [catalog, photoUrls] = await Promise.all([
    client.from("themes").select("id,name,slug,thumbnail_url,price")
      .or("is_active.eq.true,id.eq." + invitation.theme_id).order("price").returns<Theme[]>(),
    signPhotos(client, content.gallery, userId),
  ]);
  if (catalog.error) throw catalog.error;
  return <InvitationEditor themes={catalog.data} themeId={invitation.theme_id} invitationId={id} status={invitation.status}
    initialContent={content} initialSlug={invitation.slug} photoUrls={photoUrls} userId={userId} />;
}
