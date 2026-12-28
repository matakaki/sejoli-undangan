import { callbackFields, verifyCallbackSignature } from "@/lib/duitku";
import { markPaid } from "@/lib/payments";
import { serviceClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const form = await request.formData().catch(() => null);
    if (!form) return new Response("Invalid body", { status: 400 });
    const parsed = callbackFields.safeParse(Object.fromEntries(form));
    if (!parsed.success || !verifyCallbackSignature(parsed.data)) {
      return new Response("Invalid signature or payload", { status: 401 });
    }
    const payload = parsed.data;
    if (payload.resultCode !== "00") return new Response("OK");

    const db = serviceClient();
    const confirmed = await markPaid(db, payload.merchantOrderId, Number(payload.amount), payload.reference);
    return confirmed ? new Response("OK") : new Response("Payment mismatch", { status: 409 });
  } catch {
    return new Response("Callback unavailable", { status: 503 });
  }
}
