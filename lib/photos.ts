import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { photoBucket } from "./supabase/config";
import { photoPathSchema } from "./invitations";

export async function signPhotos(client: SupabaseClient, paths: string[], owner: string) {
  const allowed = paths.filter((path) => path.startsWith(owner + "/") && photoPathSchema.safeParse(path).success).slice(0, 6);
  if (!allowed.length) return {};
  const { data, error } = await client.storage.from(photoBucket).createSignedUrls(allowed, 3600);
  if (error) throw error;
  return Object.fromEntries((data ?? []).filter((file) => file.path && file.signedUrl)
    .map((file) => [file.path!, file.signedUrl!]));
}

