"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Link2, MessageCircle, RefreshCw, UserPlus, Users } from "lucide-react";
import { defaultWhatsappTemplate, type GuestRow, type RsvpRow } from "@/lib/guests";
import { invitationUrl, normalizeGuest } from "@/lib/invitations";
import { browserClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function GuestManager({ invitationId, slug, baseUrl, active, guests, rsvps }: {
  invitationId: string; slug: string; baseUrl: string; active: boolean;
  guests: GuestRow[]; rsvps: RsvpRow[];
}) {
  const router = useRouter();
  const storageKey = "sejoli-wa-" + invitationId;
  const [template, setTemplate] = useState(defaultWhatsappTemplate);
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [changingGuest, setChangingGuest] = useState<string>();
  const latest = new Map<string, RsvpRow>();
  for (const rsvp of rsvps) {
    const key = normalizeGuest(rsvp.guest_name);
    if (!latest.has(key)) latest.set(key, rsvp);
  }
  const summaries = Array.from(latest.values());
  const attending = summaries.filter((rsvp) => rsvp.attendance === "hadir");
  const outstanding = guests.filter((guest) => !latest.has(normalizeGuest(guest.name))).length;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved !== null) setTemplate(saved);
      } catch { /* The editable template remains available without browser storage. */ }
    });
    return () => cancelAnimationFrame(id);
  }, [storageKey]);

  async function addGuests(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const input = String(fields.get("names") ?? "");
    const phoneInput = String(fields.get("phone") ?? "").trim();
    let phone = phoneInput.replace(/[\s()+-]/g, "");
    if (phone.startsWith("0")) phone = "62" + phone.slice(1);
    if (phoneInput && !/^\d{8,15}$/.test(phone)) {
      setNotice({ text: "Nomor WhatsApp tidak valid.", error: true });
      return;
    }
    const known = new Set(guests.map((guest) => normalizeGuest(guest.name)));
    const names = input.split(/\r?\n/).map((name) => name.trim().replace(/\s+/g, " ")).filter((name) => {
      const key = normalizeGuest(name);
      if (!key || known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (!names.length || names.length > 100 || names.some((name) => name.length > 100)) {
      setNotice({ text: "Masukkan 1–100 nama baru dengan maksimal 100 karakter per nama.", error: true });
      return;
    }
    setBusy(true);
    try {
      const { error } = await browserClient().from("guests").insert(names.map((name) => ({
        name, invitation_id: invitationId, phone_number: mode === "single" && phone ? phone : null,
      })));
      if (error) throw new Error(error.code === "23505" ? "Salah satu nama sudah ada. Muat ulang daftar dan coba lagi." : "Daftar tamu gagal disimpan.");
      form.reset();
      setNotice({ text: names.length + " tamu ditambahkan." });
      router.refresh();
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Daftar tamu gagal disimpan.", error: true });
    } finally { setBusy(false); }
  }

  async function copy(text: string, success: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice({ text: success });
    } catch { setNotice({ text: "Clipboard tidak dapat diakses. Salin teks dari pratinjau.", error: true }); }
  }

  async function toggleSent(guest: GuestRow) {
    setChangingGuest(guest.id);
    try {
      const { error } = await browserClient().from("guests")
        .update({ wa_sent_status: !guest.wa_sent_status }).eq("id", guest.id).eq("invitation_id", invitationId);
      if (error) throw error;
      router.refresh();
    } catch { setNotice({ text: "Status WhatsApp gagal diperbarui.", error: true }); }
    finally { setChangingGuest(undefined); }
  }

  function guestMessage(name: string, url: string) {
    const filled = template.replace(/\{(nama|link)\}/g, (_, token) => token === "nama" ? name : url);
    return template.includes("{link}") ? filled : filled + "\n" + url;
  }

  const example = guests[0]?.name || "Tamu Undangan";
  return <div className="guest-layout">
    {!active && <div className="notice">Undangan masih privat. Aktifkan undangan sebelum membagikan tautan.{" "}
      <Link className="text-link" href={"/dashboard/" + invitationId + "/checkout"}>Buka checkout</Link>
    </div>}
    <div className="summary-grid">
      {[
        ["Daftar tamu", guests.length],
        ["Hadir", attending.length],
        ["Tidak hadir", summaries.length - attending.length],
        ["Belum merespons", outstanding],
        ["Estimasi hadir", attending.reduce((total, rsvp) => total + rsvp.guest_count, 0)],
      ].map(([label, count]) => <div className="panel summary-card" key={label}><small>{label}</small><strong>{count}</strong></div>)}
    </div>
    <div className="guest-options">
      <section className="panel checkout-panel"><h2><UserPlus size={19} /> Tambah tamu</h2>
        <div className="card-actions">
          <Button type="button" variant={mode === "single" ? "default" : "outline"} size="sm" onClick={() => setMode("single")}>Satuan</Button>
          <Button type="button" variant={mode === "bulk" ? "default" : "outline"} size="sm" onClick={() => setMode("bulk")}>Banyak sekaligus</Button>
        </div>
        <form className="form-stack" onSubmit={addGuests} key={mode}>
          {mode === "single" ? <>
            <Field label="Nama tamu"><input name="names" maxLength={100} required /></Field>
            <Field label="Nomor WhatsApp (opsional)"><input name="phone" type="tel" maxLength={25} placeholder="0812..." /></Field>
          </> : <Field label="Daftar nama" hint="Satu nama per baris."><textarea name="names" rows={5} maxLength={10200} required /></Field>}
          <Button disabled={busy}><UserPlus size={16} /> {busy ? "Menambahkan…" : "Tambah ke daftar"}</Button>
        </form>
      </section>
      <section className="panel checkout-panel"><h2><MessageCircle size={19} /> Templat WhatsApp</h2>
        <Field label="Pesan pengantar" hint={'Gunakan {nama} dan {link} untuk mengisi nama dan tautan otomatis.'}>
          <textarea rows={5} maxLength={1800} value={template} onChange={(event) => {
            const value = event.target.value;
            setTemplate(value);
            try { localStorage.setItem(storageKey, value); } catch { /* Editing remains available. */ }
          }} />
        </Field>
        <details><summary>Pratinjau pesan</summary><p className="message-preview">{guestMessage(example, invitationUrl(baseUrl, slug, example))}</p></details>
      </section>
    </div>
    {notice && <p role={notice.error ? "alert" : "status"} className={notice.error ? "notice error" : "notice"}>{notice.text}</p>}
    <section className="panel table-panel">
      <h2><Users size={20} /> Daftar tamu</h2>
      {guests.length ? <div className="table-scroll"><table>
        <thead><tr><th scope="col">Nama</th><th scope="col">RSVP</th><th scope="col">WhatsApp</th><th scope="col">Bagikan</th></tr></thead>
        <tbody>{guests.map((guest) => {
          const link = invitationUrl(baseUrl, slug, guest.name);
          const text = guestMessage(guest.name, link);
          const wa = "https://wa.me/" + (guest.phone_number || "") + "?text=" + encodeURIComponent(text);
          const reply = latest.get(normalizeGuest(guest.name));
          return <tr key={guest.id}>
            <td><strong>{guest.name}</strong>{guest.phone_number && <small className="block">{guest.phone_number}</small>}</td>
            <td>{reply?.attendance === "hadir" ? "Hadir" : reply ? "Tidak hadir" : "Belum merespons"}</td>
            <td><Button type="button" variant="outline" size="sm" aria-pressed={guest.wa_sent_status} disabled={changingGuest === guest.id} onClick={() => void toggleSent(guest)}>
              {guest.wa_sent_status && <Check size={15} />}{guest.wa_sent_status ? "Terkirim" : "Tandai terkirim"}
            </Button></td>
            <td><div className="card-actions">
              <Button type="button" variant="ghost" size="sm" onClick={() => void copy(link, "Tautan disalin.")}><Link2 size={15} /> Salin Tautan</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => void copy(text, "Pesan disalin.")}><Copy size={15} /> Salin Teks</Button>
              {active && <Button asChild size="sm"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Kirim via WA</a></Button>}
            </div></td>
          </tr>;
        })}</tbody>
      </table></div> : <p className="muted">Belum ada tamu yang ditambahkan.</p>}
    </section>
    <section className="panel table-panel">
      <div className="section-title-row"><h2>Rekap RSVP</h2><Button type="button" variant="outline" size="sm" onClick={() => router.refresh()}><RefreshCw size={15} /> Perbarui</Button></div>
      {summaries.length ? <div className="table-scroll"><table><thead><tr>
        <th scope="col">Nama</th><th scope="col">Kehadiran</th><th scope="col">Jumlah</th><th scope="col">Ucapan</th>
      </tr></thead><tbody>{summaries.map((rsvp) => <tr key={rsvp.id}>
        <td>{rsvp.guest_name}</td><td>{rsvp.attendance === "hadir" ? "Hadir" : "Tidak hadir"}</td>
        <td>{rsvp.guest_count}</td><td className="rsvp-message">{rsvp.message || "—"}</td>
      </tr>)}</tbody></table></div> : <p className="muted">Belum ada konfirmasi kehadiran.</p>}
    </section>
  </div>;
}
