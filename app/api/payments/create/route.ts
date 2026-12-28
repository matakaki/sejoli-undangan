import { randomUUID } from "node:crypto";
import { z } from "zod";
import { canPublish, readContent, type Invitation } from "@/lib/invitations";
import { createTransaction, DuitkuError, duitkuConfig, paymentMinutes } from "@/lib/duitku";
import { markFailed, paymentView } from "@/lib/payments";
import { paymentMethods, type Payment } from "@/lib/payment-types";
import { serverClient, serviceClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/utils";

const inputSchema = z.object({
  invitationId: z.uuid(), method: z.enum(paymentMethods.map((method) => method.code)),
});

export async function POST(request: Request) {
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data pembayaran tidak valid." }, { status: 400 });
  const { invitationId, method } = parsed.data;
  try {
    const client = await serverClient();
    const { data: auth } = await client.auth.getClaims();
    if (!auth?.claims.sub || typeof auth.claims.email !== "string") {
      return Response.json({ error: "Silakan masuk kembali." }, { status: 401 });
    }
    const { data: invitation, error: lookupError } = await client.from("invitations").select("*")
      .eq("id", invitationId).eq("user_id", auth.claims.sub).maybeSingle<Invitation>();
    if (lookupError) throw lookupError;
    if (!invitation) return Response.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
    const content = readContent(invitation.content_json);
    if (!canPublish(content)) return Response.json({ error: "Lengkapi data undangan sebelum membayar." }, { status: 422 });

    duitkuConfig();
    const callbackBase = process.env.DUITKU_CALLBACK_BASE_URL || appUrl();
    const callbackUrl = new URL("/api/payments/callback", callbackBase);
    if (callbackUrl.protocol !== "https:") {
      return Response.json({ error: "Konfigurasikan URL HTTPS publik untuk webhook Duitku." }, { status: 503 });
    }
    const db = serviceClient();
    const orderId = "SEJ-" + randomUUID();
    const { data, error } = await db.rpc("begin_checkout", {
      owner_id: auth.claims.sub, invite_id: invitationId, order_id: orderId, method,
    });
    if (error) throw error;
    const payment = (Array.isArray(data) ? data[0] : data) as Payment | null;
    if (!payment?.merchant_order_id) {
      return Response.json({ error: "Undangan sudah aktif atau tema tidak tersedia." }, { status: 409 });
    }
    if (payment.merchant_order_id !== orderId) return Response.json(await paymentView(payment));

    let created;
    try {
      created = await createTransaction({
        orderId, amount: payment.amount, paymentMethod: method, email: auth.claims.email,
        name: content.bride.name, returnUrl: appUrl() + "/dashboard/" + invitationId + "/checkout",
        callbackUrl: callbackUrl.href,
      });
    } catch (gatewayError) {
      if (gatewayError instanceof DuitkuError && gatewayError.rejected) {
        await markFailed(db, orderId);
        return Response.json({ error: "Duitku menolak transaksi. Periksa channel Sandbox atau pilih metode lain." }, { status: 502 });
      }
      return Response.json({ ...await paymentView(payment), notice: "Duitku belum mengembalikan rincian pembayaran. Cek status sebelum mencoba lagi." });
    }
    const { data: updated, error: storageError } = await db.from("transactions").update({
      duitku_reference: created.reference, va_number: created.vaNumber || null,
      qr_string: created.qrString || null, payment_url: created.paymentUrl,
      expires_at: new Date(Date.now() + paymentMinutes * 60_000).toISOString(),
    }).eq("merchant_order_id", orderId).select().single<Payment>();
    if (storageError) throw storageError;
    return Response.json(await paymentView(updated), { status: 201 });
  } catch {
    return Response.json({ error: "Tagihan gagal diproses. Muat ulang halaman dan cek status tagihan." }, { status: 502 });
  }
}
