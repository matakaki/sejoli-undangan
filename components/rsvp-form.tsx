"use client";

import { useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Field } from "@/components/ui/field";
import type { Attendance } from "@/lib/invitations";

export type Wish = { id: string; guest_name: string; message: string };

export function RsvpForm({ slug, guestName, initialWishes }: { slug: string | null; guestName: string; initialWishes: Wish[] }) {
  const [attendance, setAttendance] = useState<Attendance>("hadir");
  const [wishes, setWishes] = useState(initialWishes);
  const demoId = useRef(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError(false);
    setNotice("");
    try {
      const name = String(fields.get("guestName") ?? "").trim();
      if (!name) throw new Error("Isi nama Anda terlebih dahulu.");
      let data: Wish;
      if (slug === null) {
        data = { id: "local-" + ++demoId.current, guest_name: name, message: String(fields.get("message") ?? "").trim() };
      } else {
        const response = await fetch("/api/rsvp", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug, guestName: name, attendance,
            guestCount: attendance === "hadir" ? Number(fields.get("guestCount")) : 0,
            message: fields.get("message"), website: fields.get("website"),
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        data = result;
      }
      if (data.message) setWishes((previous) => [data, ...previous].slice(0, 50));
      const message = form.elements.namedItem("message");
      if (message instanceof HTMLTextAreaElement) message.value = "";
      setNotice(slug === null ? "Simulasi berhasil. Data akan hilang saat halaman dimuat ulang." : "Terima kasih, konfirmasi Anda sudah tersimpan.");
    } catch (failure) {
      setError(true);
      setNotice(failure instanceof Error ? failure.message : "RSVP gagal disimpan.");
    } finally { setBusy(false); }
  }

  return <section className="invite-section invite-rsvp" tabIndex={-1}>
    <MessageCircle size={21} className="mx-auto" />
    <h2>RSVP &amp; Ucapan</h2>
    {slug === null && <p>Coba kirim ucapan. Nama dan pesan hanya tampil sementara di perangkat Anda.</p>}
    <form className="form-stack" onSubmit={submit}>
      <Field label="Nama"><input name="guestName" defaultValue={guestName} maxLength={100} required /></Field>
      <Field label="Kehadiran"><select name="attendance" value={attendance} onChange={(event) => setAttendance(event.target.value as Attendance)}>
        <option value="hadir">Hadir</option><option value="tidak_hadir">Tidak hadir</option>
      </select></Field>
      {attendance === "hadir" && <Field label="Jumlah tamu (termasuk Anda)"><input name="guestCount" type="number" min="1" max="10" defaultValue="1" required /></Field>}
      <Field label="Ucapan (opsional)"><textarea name="message" maxLength={500} rows={3} /></Field>
      <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <button className="invite-button" disabled={busy}><Send size={16} /> {busy ? "Mengirim…" : "Kirim RSVP"}</button>
      {notice && <p className={error ? "notice error" : "notice"} role={error ? "alert" : "status"}>{notice}</p>}
    </form>
    {!!wishes.length && <ul className="wishes" aria-label="Daftar ucapan">{wishes.map((wish) => <li key={wish.id}><strong>{wish.guest_name}</strong><p>{wish.message}</p></li>)}</ul>}
  </section>;
}
