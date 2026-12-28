export const paymentMethods = [
  { code: "BC", label: "BCA Virtual Account" },
  { code: "M2", label: "Mandiri Virtual Account" },
  { code: "I1", label: "BNI Virtual Account" },
  { code: "BR", label: "BRI Virtual Account" },
  { code: "NQ", label: "QRIS" },
] as const;

export type PaymentMethod = typeof paymentMethods[number]["code"];
export type PaymentStatus = "pending" | "paid" | "failed";
export type Payment = {
  id: string; invitation_id: string; merchant_order_id: string; duitku_reference: string | null;
  payment_method: PaymentMethod; amount: number; status: PaymentStatus; created_at: string;
  expires_at: string; va_number: string | null; qr_string: string | null; payment_url: string | null;
};
export type PaymentView = {
  orderId: string; amount: number; method: PaymentMethod; status: PaymentStatus;
  expiresAt: string; vaNumber: string | null; qrImage: string | null; paymentUrl: string | null;
};
