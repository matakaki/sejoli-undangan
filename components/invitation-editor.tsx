"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { ArrowLeft, ArrowRight, ImagePlus, Music2, Save, Trash2, VolumeX } from "lucide-react";
import { ThemeRenderer } from "@/components/themes";
import { useBackgroundMusic } from "@/components/themes/background-music";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { canPublish, contentSchema, slugSchema, statusLabels, type Content, type InvitationStatus, type Theme } from "@/lib/invitations";
import { defaultMusic, extractYoutubeId, isDirectAudioUrl, musicPresets, type MusicConfig, type MusicMode } from "@/lib/music";
import { browserClient } from "@/lib/supabase/browser";
import { photoBucket } from "@/lib/supabase/config";

const steps = ["Mempelai", "Waktu & lokasi", "Galeri & musik", "Amplop"];

export function InvitationEditor({ themes, themeId, initialContent, initialSlug, invitationId, status = "draft", photoUrls, userId }: {
  themes: Theme[]; themeId: string; initialContent: Content; initialSlug: string;
  invitationId?: string; status?: InvitationStatus; photoUrls: Record<string, string>; userId: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [content, setContent] = useState(initialContent);
  const [slug, setSlug] = useState(initialSlug);
  const [selectedTheme, setSelectedTheme] = useState(themeId);
  const [images, setImages] = useState(photoUrls);
  const [availability, setAvailability] = useState<{ slug: string; message: string; available: boolean }>({ slug: "", message: "", available: false });
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const music: MusicConfig = content.music ?? defaultMusic;
  const musicTester = useBackgroundMusic(music, 0.6);
  const theme = themes.find((item) => item.id === selectedTheme) ?? themes[0];
  const locked = status === "active" || status === "pending_payment";
  const slugValid = slugSchema.safeParse(slug).success;

  useEffect(() => {
    if (!slugValid || locked) return;
    const abort = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({ slug });
        if (invitationId) query.set("editing", invitationId);
        const response = await fetch("/api/slugs?" + query, { signal: abort.signal, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        setAvailability({ slug, available: result.available, message: result.available ? "Slug tersedia." : "Slug sudah dipakai." });
      } catch {
        if (!abort.signal.aborted) setAvailability({ slug, available: false, message: "Slug gagal diperiksa. Coba ubah slug atau simpan untuk memeriksa lagi." });
      }
    }, 300);
    return () => { window.clearTimeout(timer); abort.abort(); };
  }, [slug, slugValid, locked, invitationId]);

  function updateEvent(kind: keyof Content["events"], field: keyof Content["events"]["ceremony"], value: string) {
    setContent((previous) => ({
      ...previous, events: { ...previous.events, [kind]: { ...previous.events[kind], [field]: value } },
    }));
  }

  function updateMusic(patch: Partial<MusicConfig>) {
    musicTester.pause();
    setContent((previous) => ({
      ...previous,
      music: { ...(previous.music ?? defaultMusic), ...patch },
    }));
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length || uploading) return;
    if (files.length > 6 - content.gallery.length) {
      setNotice({ text: "Galeri hanya dapat memuat 6 foto.", error: true });
      return;
    }

    setUploading(true);
    setNotice(undefined);
    try {
      const client = browserClient();
      for (const file of files) {
        if (!file.type.startsWith("image/")) throw new Error("Pilih file gambar yang valid.");
        const compressed = await imageCompression(file, {
          fileType: "image/webp", maxSizeMB: 0.225, maxWidthOrHeight: 1400, useWebWorker: true,
        });
        if (compressed.type !== "image/webp" || compressed.size >= 250000) {
          throw new Error("Foto tidak dapat diproses ke WebP di bawah 250 KB.");
        }
        const path = userId + "/" + crypto.randomUUID() + ".webp";
        const { error } = await client.storage.from(photoBucket).upload(path, compressed, { contentType: "image/webp" });
        if (error) throw new Error("Foto gagal diunggah. Silakan coba lagi.");
        const { data } = await client.storage.from(photoBucket).createSignedUrl(path, 3600);
        if (!data) throw new Error("Pratinjau foto gagal dimuat.");
        setImages((previous) => ({ ...previous, [path]: data.signedUrl }));
        setContent((previous) => ({ ...previous, gallery: [...previous.gallery, path] }));
      }
      setNotice({ text: "Foto ditambahkan. Simpan untuk memperbarui undangan." });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Foto gagal ditambahkan.", error: true });
    } finally { setUploading(false); }
  }

  async function save(checkout = false) {
    const parsed = contentSchema.safeParse(content);
    if (!slugValid || !parsed.success) {
      const issue = parsed.error?.issues[0];
      const field = issue?.path.at(-1);
      setNotice({ text: !slugValid ? "Isi slug yang valid." : field === "mapUrl"
        ? "Isi tautan HTTPS Google Maps yang valid." : issue?.path[0] === "music" && issue.message
        ? issue.message : "Periksa format dan panjang isian pada setiap langkah.", error: true });
      return;
    }
    if ((checkout || status === "active") && !canPublish(parsed.data)) {
      setNotice({ text: "Lengkapi kedua nama, minimal satu acara dengan nama, tanggal dan lokasi, serta setiap rekening yang ditambahkan.", error: true });
      return;
    }
    setBusy(true);
    setNotice(undefined);
    try {
      const client = browserClient();
      const values = { slug, content_json: parsed.data, theme_id: selectedTheme };
      const request = invitationId
        ? client.from("invitations").update(values).eq("id", invitationId)
        : client.from("invitations").insert(values);
      const { data, error } = await request.select("id").single();
      if (error) throw new Error(error.code === "23505" ? "Slug sudah dipakai. Pilih slug lain." : error.message);
      setNotice({ text: "Undangan tersimpan." });
      if (checkout) router.push("/dashboard/" + data.id + "/checkout");
      else if (!invitationId) router.replace("/dashboard/" + data.id + "/edit");
      else router.refresh();
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Undangan gagal disimpan.", error: true });
    } finally { setBusy(false); }
  }

  return <>
    <Link href="/dashboard" className="back-link"><ArrowLeft size={16} /> Undangan Saya</Link>
    <div className="page-heading"><div><h1>{invitationId ? "Edit Undangan" : "Buat Undangan"}</h1>
      </div><span className={`status-chip ${status}`}>{statusLabels[status]}</span></div>
    <div className="editor-grid">
      <section className="panel editor-panel" aria-label="Editor undangan">
        <div className="wizard-tabs" aria-label="Langkah editor">{steps.map((title, index) =>
          <button type="button" title={title} key={title} aria-current={index === step ? "step" : undefined} onClick={() => setStep(index)}>
            {title}
          </button>)}</div>
        <fieldset disabled={busy} className="form-stack">
          <legend className="sr-only">{steps[step]}</legend>
          {step === 0 && <>
            <Field label="Tema undangan"><select disabled={locked} value={selectedTheme} onChange={(event) => setSelectedTheme(event.target.value)}>
              {themes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></Field>
            <Field label="Alamat undangan" hint={locked ? "Tautan dikunci saat pembayaran dibuat." : "Gunakan huruf kecil, angka, dan tanda hubung."}>
              <div className="slug-field"><span>/</span><input value={slug} maxLength={64} disabled={locked} placeholder="contoh-adeline-rahadian"
                onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/\s/g, "-"))} /></div>
            </Field>
            {!locked && slug && <p aria-live="polite" className={availability.slug === slug && availability.available ? "success-text" : "muted"}>
              {!slugValid ? "Slug tidak valid." : availability.slug !== slug ? "Memeriksa slug…" : availability.message}
            </p>}
            {(["bride", "groom"] as const).map((key) => <div className="form-section form-stack" key={key}>
              <Field label={key === "bride" ? "Nama mempelai wanita" : "Nama mempelai pria"}>
                <input maxLength={80} value={content[key].name} placeholder={key === "bride" ? "Adeline" : "Rahadian"}
                  onChange={(event) => setContent({ ...content, [key]: { ...content[key], name: event.target.value } })} />
              </Field>
              <Field label="Nama orang tua (opsional)"><input maxLength={140} value={content[key].parents}
                onChange={(event) => setContent({ ...content, [key]: { ...content[key], parents: event.target.value } })} /></Field>
            </div>)}
          </>}
          {step === 1 && <>
            <Field label="Zona waktu"><select value={content.timezone} onChange={(event) => setContent({ ...content, timezone: event.target.value as Content["timezone"] })}>
              <option value="Asia/Jakarta">WIB (UTC+7)</option><option value="Asia/Makassar">WITA (UTC+8)</option>
              <option value="Asia/Jayapura">WIT (UTC+9)</option>
            </select></Field>
            {(["ceremony", "reception"] as const).map((kind) => <div className="form-section form-stack" key={kind}>
              <h3>{kind === "ceremony" ? "Akad Nikah" : "Resepsi"}</h3>
              <Field label="Nama acara"><input maxLength={60} value={content.events[kind].name} onChange={(event) => updateEvent(kind, "name", event.target.value)} /></Field>
              <Field label="Tanggal dan waktu"><input type="datetime-local" value={content.events[kind].date.slice(0, 16)} onChange={(event) => updateEvent(kind, "date", event.target.value)} /></Field>
              <Field label="Nama lokasi"><input maxLength={120} value={content.events[kind].venue} onChange={(event) => updateEvent(kind, "venue", event.target.value)} /></Field>
              <Field label="Alamat"><textarea maxLength={280} rows={2} value={content.events[kind].address} onChange={(event) => updateEvent(kind, "address", event.target.value)} /></Field>
              <Field label="Tautan Google Maps"><input type="url" value={content.events[kind].mapUrl} placeholder="https://maps.app.goo.gl/..."
                onChange={(event) => updateEvent(kind, "mapUrl", event.target.value)} /></Field>
            </div>)}
          </>}
          {step === 2 && <>
            <p className="muted">Maksimal enam foto. Foto pertama menjadi sampul. Gambar dikompresi otomatis ke WebP di bawah 250 KB.</p>
            <label className="upload-box"><ImagePlus size={24} />{uploading ? "Mengompresi dan mengunggah…" : "Pilih foto"}
              <input type="file" accept="image/*" multiple disabled={uploading || content.gallery.length >= 6} onChange={upload} /></label>
            <div className="editor-photos">{content.gallery.map((path, index) => <div key={path}>
              {images[path] && (
                // eslint-disable-next-line @next/next/no-img-element -- signed photo URLs can belong to any configured Supabase host
                <img src={images[path]} alt={`Foto ${index + 1}`} />
              )}
              <Button type="button" variant="outline" size="sm" aria-label={`Hapus foto ${index + 1}`} disabled={uploading}
                onClick={() => setContent({ ...content, gallery: content.gallery.filter((photo) => photo !== path) })}><Trash2 size={15} /></Button>
            </div>)}</div>

            <div className="form-section form-stack">
              <h3>Musik latar undangan</h3>
              {musicTester.host}
              <Field label="Sumber musik">
                <select value={music.mode} onChange={(event) => updateMusic({ mode: event.target.value as MusicMode })}>
                  <option value="preset">Lagu bawaan Sejoli</option>
                  <option value="youtube">Link YouTube (pihak ketiga)</option>
                  <option value="url">Link audio MP3/M4A langsung (HTTPS)</option>
                  <option value="none">Tanpa musik</option>
                </select>
              </Field>

              {music.mode === "preset" && (
                <Field label="Pilih lagu bawaan">
                  <select value={music.preset} onChange={(event) => updateMusic({ preset: event.target.value })}>
                    {musicPresets.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </select>
                </Field>
              )}

              {music.mode === "youtube" && (
                <Field label="Tautan YouTube" hint="Contoh: https://youtu.be/dQw4w9WgXcQ atau https://www.youtube.com/watch?v=...">
                  <input
                    type="url"
                    maxLength={300}
                    value={music.url}
                    placeholder="https://youtu.be/..."
                    onChange={(event) => updateMusic({ url: event.target.value })}
                  />
                </Field>
              )}

              {music.mode === "url" && (
                <Field label="Tautan file audio (HTTPS)" hint="Harus tautan langsung ke file .mp3 / .m4a / .ogg yang dapat diakses publik.">
                  <input
                    type="url"
                    maxLength={300}
                    value={music.url}
                    placeholder="https://cdn.contoh.com/lagu-pernikahan.mp3"
                    onChange={(event) => updateMusic({ url: event.target.value })}
                  />
                </Field>
              )}

              {music.mode === "youtube" && music.url && (
                <p className={extractYoutubeId(music.url) ? "success-text" : "notice error"}>
                  {extractYoutubeId(music.url)
                    ? `Video YouTube terdeteksi (ID: ${extractYoutubeId(music.url)}). Klik "Tes lagu" untuk memastikan embed diizinkan.`
                    : "Format tautan YouTube belum valid."}
                </p>
              )}

              {music.mode === "url" && music.url && !isDirectAudioUrl(music.url) && (
                <p className="notice error">Gunakan tautan audio HTTPS publik yang valid.</p>
              )}

              {music.mode !== "none" && (
                <div className="card-actions">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      (music.mode === "youtube" && !extractYoutubeId(music.url)) ||
                      (music.mode === "url" && !isDirectAudioUrl(music.url))
                    }
                    onClick={musicTester.toggle}
                  >
                    {musicTester.playing ? <><VolumeX size={15} /> Hentikan tes</> : <><Music2 size={15} /> Tes lagu</>}
                  </Button>
                </div>
              )}

              {musicTester.error && <p className="notice error" role="alert">{musicTester.error}</p>}
              {(music.mode === "youtube" || music.mode === "url") && (
                <small className="muted">
                  Catatan: Hak cipta dan ketersediaan pemutaran lagu dari tautan pihak ketiga sepenuhnya menjadi tanggung jawab pembuat undangan.
                </small>
              )}
            </div>
          </>}
          {step === 3 && <>
            <p className="muted">Tambahkan rekening yang ingin ditampilkan pada undangan.</p>
            {content.accounts.map((account, index) => <div className="form-section form-stack" key={index}>
              {([["bank", "Nama bank", 50], ["number", "Nomor rekening", 40], ["holder", "Nama pemilik", 80]] as const).map(([field, label, max]) =>
                <Field key={field} label={label}><input maxLength={max} value={account[field]} inputMode={field === "number" ? "numeric" : undefined}
                  onChange={(event) => setContent({ ...content, accounts: content.accounts.map((item, i) => i === index ? { ...item, [field]: event.target.value } : item) })} /></Field>)}
              <Button type="button" variant="ghost" size="sm" onClick={() => setContent({ ...content, accounts: content.accounts.filter((_, i) => i !== index) })}>
                <Trash2 size={15} /> Hapus rekening
              </Button>
            </div>)}
            <Button type="button" variant="outline" disabled={content.accounts.length >= 4}
              onClick={() => setContent({ ...content, accounts: [...content.accounts, { bank: "", number: "", holder: "" }] })}>Tambah rekening</Button>
          </>}
        </fieldset>
        <div className="editor-footer">
          {step > 0 && <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Kembali</Button>}
          {step < steps.length - 1 && <Button type="button" variant="outline" onClick={() => setStep(step + 1)}>Lanjut <ArrowRight size={16} /></Button>}
          <Button type="button" variant={step === 3 && status !== "active" ? "outline" : "default"} disabled={busy || uploading} onClick={() => void save()}>
            <Save size={16} /> {busy ? "Menyimpan…" : "Simpan"}
          </Button>
          {step === 3 && status !== "active" && <Button type="button" disabled={busy || uploading} onClick={() => void save(true)}>Lanjut ke pembayaran <ArrowRight size={16} /></Button>}
        </div>
        {notice && <p className={notice.error ? "notice error" : "notice"} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      </section>
      <aside className="panel editor-preview">
        <h2>Pratinjau</h2>
        <div className="phone-preview max-w-[480px]">
          <ThemeRenderer theme={theme.slug} content_json={content} guestName="Tamu Undangan" photos={content.gallery.map((path) => images[path]).filter(Boolean)} preview />
        </div>
      </aside>
    </div>
  </>;
}
