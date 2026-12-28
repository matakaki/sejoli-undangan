"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyNumber({ number }: { number: string }) {
  const [message, setMessage] = useState("");
  return <><button type="button" className="invite-button" onClick={async () => {
    try {
      await navigator.clipboard.writeText(number);
      setMessage("Nomor disalin");
    } catch { setMessage("Salin nomor secara manual"); }
  }}>{message === "Nomor disalin" ? <Check size={15} /> : <Copy size={15} />} Salin rekening</button>
  {message && <small role="status" className="block mt-2">{message}</small>}</>;
}
