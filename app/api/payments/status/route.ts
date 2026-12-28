import { z } from "zod";
import { checkTransactionStatus, DuitkuError } from "@/lib/duitku";
import { markFailed, markPaid, paymentView } from "@/lib/payments";
import type { Payment } from "@/lib/payment-types";
import { serverClient, serviceClient } from "@/lib/supabase/server";

const inputSchema = z.object({ orderId: z.string().regex(/^SEJ-[0-9a-f-]{36}$/) });

export async function POST(request: Request) {
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Nomor transaksi tidak valid." }, { status: 400 });
  const { orderId } = parsed.data;

  try {
    const client = await serverClient();
    const { data: auth } = await client.auth.getClaims();
    if (!auth?.claims.sub) return Response.json({ error: "Silakan masuk kembali." }, { status: 401 });
    const { data: payment, error } = await client.from("transactions").select("*")
      .eq("merchant_order_id", orderId).maybeSingle<Payment>();
    if (error) throw error;
    if (!payment) return Response.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    if (payment.status !== "pending") return Response.json(await paymentView(payment));

    const db = serviceClient();
    const now = new Date();
    const { data: claimed, error: claimError } = await db.from("transactions")
      .update({ last_checked_at: now.toISOString() })
      .eq("merchant_order_id", orderId).eq("status", "pending")
      .or("last_checked_at.is.null,last_checked_at.lt." + new Date(now.getTime() - 10_000).toISOString())
      .select("id").maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return Response.json({ error: "Tunggu beberapa detik sebelum mengecek lagi." }, { status: 429 });

    let remote;
    try {
      remote = await checkTransactionStatus(orderId);
    } catch (gatewayError) {
      const expiredWithoutReference = !payment.duitku_reference && new Date(payment.expires_at) <= now;
      if (!(expiredWithoutReference && gatewayError instanceof DuitkuError && gatewayError.status === 404)) throw gatewayError;
      await markFailed(db, orderId);
    }

    if (remote) {
      if (remote.merchantOrderId !== orderId || remote.amount !== payment.amount ||
        (payment.duitku_reference && remote.reference !== payment.duitku_reference)) {
        return Response.json({ error: "Rincian dari Duitku tidak cocok dengan tagihan." }, { status: 409 });
      }
      if (remote.statusCode === "00" && !await markPaid(db, orderId, remote.amount, remote.reference)) {
        return Response.json({ error: "Pembayaran belum dapat dicatat." }, { status: 409 });
      }
      if (remote.statusCode === "02") await markFailed(db, orderId);
    }

    const { data: updated, error: readError } = await db.from("transactions").select("*")
      .eq("merchant_order_id", orderId).single<Payment>();
    if (readError) throw readError;
    return Response.json(await paymentView(updated));
  } catch {
    return Response.json({ error: "Status pembayaran belum dapat diperiksa. Coba lagi sebentar." }, { status: 502 });
  }
}
