"use client";

import { useEffect, useState } from "react";

export function Countdown({ target, checkout = false }: { target: number; checkout?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const start = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(start); window.clearInterval(interval); };
  }, []);

  if (now === null) return <span aria-label="Memuat hitung mundur">—</span>;
  const seconds = Math.max(0, Math.ceil((target - now) / 1000));
  const parts = [
    { value: Math.floor(seconds / 86400), label: "Hari" },
    { value: Math.floor(seconds / 3600) % 24, label: "Jam" },
    { value: Math.floor(seconds / 60) % 60, label: "Menit" },
    { value: seconds % 60, label: "Detik" },
  ];
  if (checkout) return seconds > 0
    ? <span className="tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>
    : <span>Waktu pembayaran habis</span>;
  return <div className="countdown">{parts.map(({ value, label }) =>
    <div key={label}><strong>{String(value).padStart(2, "0")}</strong><small>{label}</small></div>)}</div>;
}
