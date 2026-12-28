import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { PaymentMethod } from "./payment-types";

export const paymentMinutes = 60;
export const sandboxMode = process.env.DUITKU_SANDBOX_MODE !== "false";

export function duitkuConfig() {
  const merchant = process.env.DUITKU_MERCHANT_CODE;
  const key = process.env.DUITKU_API_KEY;
  if (!merchant || !key) throw new Error("Konfigurasi Duitku belum diisi.");
  return {
    merchant, key,
    host: sandboxMode ? "https://sandbox.duitku.com" : "https://passport.duitku.com",
  };
}

export class DuitkuError extends Error {
  constructor(public readonly status: number) {
    super("Permintaan ke Duitku gagal.");
  }

  get rejected() {
    return [400, 401, 403, 404, 422].includes(this.status);
  }
}

function sign(value: string, key: string) {
  return createHmac("sha256", key).update(value, "utf8").digest("hex");
}

const gatewayAmount = z.union([z.string().regex(/^\d+(?:\.0+)?$/), z.number()]).pipe(
  z.coerce.number<string | number>().int().positive(),
);

async function post<T>(path: string, payload: Record<string, unknown>, schema: z.ZodType<T>) {
  const { host } = duitkuConfig();
  const response = await fetch(host + "/webapi/api/merchant/" + path, {
    method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new DuitkuError(response.status);
  return schema.parse(await response.json());
}

export async function createTransaction(input: {
  orderId: string; amount: number; paymentMethod: PaymentMethod; email: string;
  name: string; returnUrl: string; callbackUrl: string;
}) {
  const { merchant, key, host } = duitkuConfig();
  const productDetails = "Aktivasi undangan digital Sejoli";
  const result = await post("v2/inquiry", {
    merchantCode: merchant, merchantOrderId: input.orderId, paymentAmount: input.amount,
    productDetails, email: input.email, customerVaName: Array.from(input.name).slice(0, 20).join(""),
    paymentMethod: input.paymentMethod, returnUrl: input.returnUrl, callbackUrl: input.callbackUrl,
    signatureVersion: "2",
    signature: sign(merchant + input.orderId + input.amount + input.email + input.paymentMethod, key),
    expiryPeriod: paymentMinutes,
    itemDetails: [{ name: productDetails, price: input.amount, quantity: 1 }],
  }, z.object({
    statusCode: z.string(), reference: z.string().min(1).max(255),
    amount: gatewayAmount, paymentUrl: z.string().nullish(),
    vaNumber: z.string().nullish(), qrString: z.string().nullish(),
  }));
  if (result.statusCode !== "00" || result.amount !== input.amount) throw new Error("Respons transaksi Duitku tidak cocok.");
  const url = result.paymentUrl ? URL.parse(result.paymentUrl) : null;
  return { ...result, paymentUrl: url?.origin === host ? url.href : null };
}

export function checkTransactionStatus(orderId: string) {
  const { merchant, key } = duitkuConfig();
  return post("transactionStatus", {
    merchantCode: merchant, merchantOrderId: orderId, signature: sign(merchant + orderId, key),
  }, z.object({
    statusCode: z.enum(["00", "01", "02"]),
    merchantOrderId: z.string().min(1),
    reference: z.string().min(1),
    amount: gatewayAmount,
  }));
}

export const callbackFields = z.object({
  merchantCode: z.string().min(1).max(50),
  amount: z.string().regex(/^\d+(?:\.0+)?$/).max(25),
  merchantOrderId: z.string().min(1).max(50),
  reference: z.string().min(1).max(255),
  paymentCode: z.string().max(50),
  resultCode: z.enum(["00", "01", "02"]),
  publisherOrderId: z.string().max(255),
  signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export function verifyCallbackSignature(payload: z.infer<typeof callbackFields>) {
  const { merchant, key } = duitkuConfig();
  if (payload.merchantCode !== merchant || !callbackFields.safeParse(payload).success) return false;
  const value = merchant + payload.amount + payload.merchantOrderId + payload.reference +
    payload.paymentCode + payload.resultCode + payload.publisherOrderId;
  return timingSafeEqual(Buffer.from(sign(value, key), "hex"), Buffer.from(payload.signature, "hex"));
}

