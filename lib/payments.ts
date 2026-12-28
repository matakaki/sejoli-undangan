import "server-only";

import QRCode from "qrcode";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Payment, PaymentView } from "./payment-types";

export async function paymentView(payment: Payment): Promise<PaymentView> {
  return {
    orderId: payment.merchant_order_id, amount: payment.amount, method: payment.payment_method,
    status: payment.status, expiresAt: payment.expires_at, vaNumber: payment.va_number,
    qrImage: payment.qr_string ? await QRCode.toDataURL(payment.qr_string, { width: 260, margin: 2 }) : null,
    paymentUrl: payment.payment_url,
  };
}

export async function markPaid(db: SupabaseClient, orderId: string, amount: number, reference: string) {
  const { data, error } = await db.rpc("confirm_payment", {
    order_id: orderId, expected_amount: amount, reference_id: reference,
  });
  if (error) throw error;
  return data === true;
}

export async function markFailed(db: SupabaseClient, orderId: string) {
  const { error } = await db.rpc("fail_payment", { order_id: orderId });
  if (error) throw error;
}
