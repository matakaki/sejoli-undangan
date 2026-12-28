"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3, Copy, CreditCard, ExternalLink, Landmark, QrCode, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/components/themes/countdown";
import { paymentMethods, type PaymentMethod, type PaymentView } from "@/lib/payment-types";
import { rupiah } from "@/lib/utils";

export function Checkout({ invitationId, themeName, price, initial }: {
  invitationId: string; themeName: string; price: number; initial: PaymentView | null;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>("BC");
  const [payment, setPayment] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const pending = payment?.status === "pending";

  async function submit(check: boolean) {
    if (busy || (check && !payment)) return;
    setBusy(true);
    setError(false);
    setNotice("");
    try {
      const response = await fetch("/api/payments/" + (check ? "status" : "create"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(check ? { orderId: payment?.orderId } : { invitationId, method }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pembayaran gagal diproses.");
      setPayment(result);
      if (result.status === "paid") {
        setNotice("Pembayaran diterima. Undangan sudah aktif.");
        router.refresh();
      } else if (result.status === "failed") {
        setNotice("Tagihan kedaluwarsa atau pembayaran gagal. Anda dapat membuat tagihan baru.");
      } else {
        setNotice(result.notice || (check ? "Duitku masih menunggu pembayaran." : ""));
      }
    } catch (failure) {
      setError(true);
      setNotice(failure instanceof Error ? failure.message : "Pembayaran gagal diproses.");
    } finally { setBusy(false); }
  }

  async function copy(number: string) {
    try {
      await navigator.clipboard.writeText(number);
      setError(false);
      setNotice("Nomor virtual account disalin.");
    } catch {
      setError(true);
      setNotice("Salin nomor virtual account secara manual.");
    }
  }

  return <div className="checkout-grid">
    <section className="panel checkout-panel">
      {pending && payment ? <>
        <div className="icon-tile">{payment.method === "NQ" ? <QrCode size={24} /> : <Landmark size={24} />}</div>
        <h2>{paymentMethods.find((item) => item.code === payment.method)?.label}</h2>
        <div className="payment-clock"><Clock3 size={18} /><Countdown target={Date.parse(payment.expiresAt)} checkout /></div>
        {payment.vaNumber && <div className="payment-data"><small>Nomor Virtual Account</small><strong>{payment.vaNumber}</strong>
          <Button type="button" variant="outline" size="sm" onClick={() => void copy(payment.vaNumber!)}><Copy size={15} /> Salin nomor</Button></div>}
        {payment.qrImage && <div className="payment-data">
          {/* eslint-disable-next-line @next/next/no-img-element -- locally generated PNG data URI */}
          <img src={payment.qrImage} width={245} height={245} alt="Kode QRIS untuk pembayaran undangan" />
          <p>Pindai dengan aplikasi pembayaran yang mendukung QRIS.</p>
        </div>}
        {!payment.vaNumber && !payment.qrImage && <p className="muted">Rincian tagihan belum tersedia di aplikasi.</p>}
        {payment.paymentUrl && <Button asChild variant="outline">
          <a href={payment.paymentUrl} target="_blank" rel="noreferrer">Buka instruksi Duitku <ExternalLink size={16} /></a>
        </Button>}
        <Button type="button" onClick={() => void submit(true)} disabled={busy}><RefreshCw size={16} /> {busy ? "Memeriksa…" : "Cek Status Pembayaran"}</Button>
      </> : payment?.status === "paid" ? <h2>Pembayaran diterima</h2> : <>
        <h2>Pilih metode pembayaran</h2>
        <div className="payment-methods">{paymentMethods.map((item) => <label key={item.code}>
          {item.code === "NQ" ? <QrCode size={19} /> : <Landmark size={19} />}
          <span>{item.label}</span><input type="radio" name="payment" value={item.code} checked={method === item.code}
            disabled={busy} onChange={() => setMethod(item.code)} />
        </label>)}</div>
        <Button type="button" disabled={busy} onClick={() => void submit(false)}><CreditCard size={17} /> {busy ? "Membuat tagihan…" : "Buat tagihan"}</Button>
      </>}
      {notice && <p className={error ? "notice error" : "notice"} role={error ? "alert" : "status"}>{notice}</p>}
    </section>
    <aside className="panel checkout-panel bill"><h2>Ringkasan tagihan</h2>
      <div><span>{themeName}</span><span>{rupiah(payment?.amount ?? price)}</span></div>
      <div className="bill-total"><strong>Total</strong><strong>{rupiah(payment?.amount ?? price)}</strong></div>
      {payment && <small>No. transaksi {payment.orderId}</small>}
    </aside>
  </div>;
}
