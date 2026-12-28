"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, MailOpen, Music2, Pause, Play, RotateCcw, VolumeX } from "lucide-react";
import { formatDate } from "@/lib/invitations";
import { fadeCover } from "./film-motion";
import { useBackgroundMusic } from "./background-music";
import { InvitationDetails, invitationData, type ThemeProps } from "./invitation";
import "./prambanan.css";
import type { CinematicTheme } from "@/lib/cinematic";

export function Cinematic({ sceneId, ...props }: ThemeProps & { sceneId: CinematicTheme }) {
  const { content_json: content, guestName, photos = [], preview } = props;
  const { bride, groom, firstEvent, events } = invitationData(content);
  const [step, setStep] = useState(0);
  const [opened, setOpened] = useState(false);
  const [paused, setPaused] = useState(false);
  const bgm = useBackgroundMusic(content.music, 0.65);
  const scene = useRef<HTMLElement>(null);
  const details = useRef<HTMLElement>(null);
  const portraits = photos.slice(0, 3);
  const chapters = [
    {
      id: "couple", title: <>{bride} <i>&amp;</i> {groom}</>, label: "Kedua mempelai",
      text: "Kami mengundang Anda untuk hadir di hari pernikahan kami.", venue: "",
    },
    ...events.map((event, index) => ({
      id: event.key, title: event.name,
      label: event.key === "ceremony" ? "Kami akan mengikat janji"
        : index > 0 && events[index - 1].name === "Akad Nikah" ? "Usai akad, mari rayakan bersama" : "Mari rayakan bersama",
      text: formatDate(event.time!, content.timezone, true) + " " +
        ({ "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" })[content.timezone],
      venue: event.venue,
    })),
    {
      id: "guest", title: "Sampai jumpa", label: "Untuk " + (guestName || "Anda"),
      text: props.children ? "Bisakah Anda hadir? Mohon kabari kami berapa orang yang akan datang."
        : "Terima kasih atas doa dan restu Anda untuk pernikahan kami.", venue: "",
    },
  ];
  const current = Math.min(step, chapters.length - 1);
  const last = current === chapters.length - 1;
  const photoIndex = last ? 0 : Math.min(current, portraits.length - 1);

  useEffect(() => {
    const stage = scene.current;
    if (!stage || paused) return;
    const container = stage.closest(".phone-preview");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function update() {
      frame = 0;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const offset = (container?.getBoundingClientRect().top ?? 0) - rect.top;
      const progress = motion.matches ? 0 : Math.min(1, Math.max(0, offset / rect.height));
      stage.style.setProperty("--travel", String(progress));
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    const target = container ?? window;
    target.addEventListener("scroll", scroll, { passive: true });
    motion.addEventListener("change", scroll);
    return () => {
      target.removeEventListener("scroll", scroll);
      motion.removeEventListener("change", scroll);
      cancelAnimationFrame(frame);
    };
  }, [paused]);

  function showDetails(rsvp = false) {
    const target = (rsvp && details.current?.querySelector<HTMLElement>(".invite-rsvp")) || details.current;
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return <article className={`invitation cinematic ${sceneId} ${opened ? "is-open" : ""} ${paused ? "is-paused" : ""}`}
    style={{ "--scene": `url("/themes/${sceneId}.webp")` } as CSSProperties}>
    {bgm.host}
    {opened && <div className="temple-controls">
      {bgm.enabled && <button type="button" aria-label={bgm.playing ? "Jeda musik" : "Putar musik"} onClick={bgm.toggle}>
        {bgm.playing ? <Music2 /> : <VolumeX />}
      </button>}
      <button type="button" className="motion-control" aria-label={paused ? "Lanjutkan animasi" : "Jeda animasi"} onClick={() => setPaused(!paused)}>
        {paused ? <Play /> : <Pause />}
      </button>
    </div>}
    <header ref={scene} className="temple-stage">
      <div className="temple-film">
        <div className="temple-landscape" />
        <div className="temple-haze" />
        {portraits.length > 0 && <div className="temple-portrait">
          {portraits.map((url, index) =>
            // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URLs and local demo photographs
            <img src={url} key={url} alt={index === photoIndex ? bride + " dan " + groom : ""}
              className={index === photoIndex ? "current-photo" : ""} />)}
        </div>}
        <div className="temple-puppet left" /><div className="temple-puppet right" />
        <div className="temple-blooms left" /><div className="temple-blooms right" />
        <div className="temple-shade" />
        <div className="temple-petals" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => <i key={i} style={{
            left: ((i * 37) % 101) + "%", animationDelay: -i * 1.37 + "s", animationDuration: 8 + (i % 6) + "s",
          }} />)}
        </div>
      </div>
      {!opened ? <div className="temple-title" key="cover-title">
        <p className="invite-kicker">Undangan Pernikahan</p>
        <h1>{bride} <i>&amp;</i> {groom}</h1>
        {firstEvent?.time && <p>{formatDate(firstEvent.time, content.timezone)}</p>}
      </div> : <div className="film-story" key="chapters">
        <div className="film-progress" aria-hidden="true">
          {chapters.map(({ id }, index) => <span key={id} className={index < current || last ? "complete" : ""}>
            {index === current && !last && <span className="film-clock"
              onAnimationEnd={() => setStep(current + 1)} />}
          </span>)}
        </div>
        <div className="film-captions" aria-live="polite" aria-atomic="true">
          {chapters.map((chapter, index) => <div key={chapter.id} className="film-caption" aria-hidden={index !== current}>
            <p className="invite-kicker">{chapter.label}</p>
            <h1>{chapter.title}</h1>
            <p>{chapter.text}</p>
            {chapter.venue && <p>{chapter.venue}</p>}
          </div>)}
        </div>
        <nav aria-label="Urutan undangan" className="film-navigation">
          <button type="button" aria-label="Bagian sebelumnya" disabled={!current}
            onClick={() => setStep(current - 1)}><ChevronLeft /></button>
          <span>{current + 1} / {chapters.length}</span>
          {last ? <button type="button" aria-label="Putar ulang" onClick={() => {
            setPaused(false);
            setStep(0);
            bgm.restart();
          }}><RotateCcw size={18} /></button> :
            <button type="button" aria-label="Bagian berikutnya" onClick={() => setStep(current + 1)}><ChevronRight /></button>}
        </nav>
      </div>}
      <div className="temple-actions" key={opened ? "details" : "open"}>
        {!opened ? <>
          <div className="temple-guest">Kepada Yth.<strong>{guestName || "Bapak / Ibu / Saudara/i"}</strong></div>
          <button type="button" className="invite-button" onClick={() => { bgm.play(); fadeCover(scene.current, () => setOpened(true)); }}>
            <MailOpen size={16} /> Buka Undangan
          </button>
        </> : <button type="button" className="invite-button" onClick={() => showDetails(last && !!props.children)}>
          {last && props.children ? "Konfirmasi Kehadiran" : "Lihat Acara"} <ChevronDown size={16} />
        </button>}
      </div>
    </header>
    {(opened || preview) && <section className="invite-details" tabIndex={-1} ref={details}>
      <InvitationDetails {...props} />
    </section>}
  </article>;
}
