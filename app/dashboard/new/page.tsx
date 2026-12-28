import { notFound } from "next/navigation";
import { InvitationEditor } from "@/components/invitation-editor";
import { requireCreator } from "@/lib/creator";
import { emptyContent, type Theme } from "@/lib/invitations";

export default async function NewInvitation({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  const { theme } = await searchParams;
  const next = "/dashboard/new" + (theme ? "?theme=" + encodeURIComponent(theme) : "");
  const { client, userId } = await requireCreator(next);
  const { data, error } = await client.from("themes").select("id,name,slug,thumbnail_url,price")
    .eq("is_active", true).order("price").returns<Theme[]>();
  if (error) throw error;
  const selected = data.find((item) => item.slug === theme) ?? data[0];
  if (!selected) notFound();
  return <InvitationEditor themes={data} themeId={selected.id} initialContent={emptyContent} initialSlug="" photoUrls={{}} userId={userId} />;
}
