import { InvitationTheme, type ThemeProps } from "./invitation";

const variantMap: Record<string, string> = {
  "senja-linen": "invite-senja",
  "teratai-pastel": "invite-teratai",
  "sakina-emerald": "invite-islami",
  "vintage-folio": "invite-vintage",
  "midnight-bloom": "invite-midnight",
  "pixel-quest": "invite-pixel",
  "cinnabar-royal": "invite-cinnabar",
  "velvet-noir": "invite-velvet",
};

export function isEditorialVariant(slug: string): boolean {
  return slug in variantMap;
}

export function EditorialVariant({ slug, ...props }: ThemeProps & { slug: string }) {
  return <InvitationTheme {...props} variant={variantMap[slug] ?? "invite-minimal"} />;
}
