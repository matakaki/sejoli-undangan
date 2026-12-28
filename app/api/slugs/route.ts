import { z } from "zod";
import { slugSchema } from "@/lib/invitations";
import { serverClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = slugSchema.safeParse(searchParams.get("slug"));
  const editing = z.uuid().nullable().safeParse(searchParams.get("editing"));
  if (!slug.success || !editing.success) return Response.json({ error: "Format slug tidak valid." }, { status: 400 });
  const client = await serverClient();
  const { data: auth } = await client.auth.getClaims();
  if (!auth?.claims.sub) return Response.json({ error: "Silakan masuk kembali." }, { status: 401 });
  const { data, error } = await client.rpc("slug_available", { candidate: slug.data, editing: editing.data });
  if (error) return Response.json({ error: "Ketersediaan slug gagal diperiksa." }, { status: 502 });
  return Response.json({ available: data === true }, { headers: { "Cache-Control": "no-store" } });
}
