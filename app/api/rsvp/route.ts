import { z } from "zod";
import { slugSchema } from "@/lib/invitations";
import { serviceClient } from "@/lib/supabase/server";

const rsvpSchema = z.object({
  slug: slugSchema,
  guestName: z.string().trim().min(1).max(100),
  attendance: z.enum(["hadir", "tidak_hadir"]),
  guestCount: z.number().int().min(0).max(10),
  message: z.string().trim().max(500),
  website: z.literal("").optional(),
}).refine(({ attendance, guestCount }) => attendance === "hadir" ? guestCount > 0 : guestCount === 0);

export async function POST(request: Request) {
  const parsed = rsvpSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Periksa nama, kehadiran, dan jumlah tamu." }, { status: 400 });
  const fields = parsed.data;
  try {
    const db = serviceClient();
    const { data, error } = await db.rpc("submit_rsvp", {
      target_slug: fields.slug, visitor_name: fields.guestName, response: fields.attendance,
      party_size: fields.guestCount, wish: fields.message,
    });
    if (error?.code === "P0002") return Response.json({ error: "Undangan tidak tersedia." }, { status: 404 });
    if (error?.code === "P0003") return Response.json({ error: "RSVP baru saja dikirim. Tunggu sebentar sebelum mengirim lagi." }, { status: 429 });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return Response.json({ id: row.id, guest_name: row.guest_name, message: row.message }, { status: 201 });
  } catch {
    return Response.json({ error: "RSVP gagal disimpan. Silakan coba lagi." }, { status: 502 });
  }
}
