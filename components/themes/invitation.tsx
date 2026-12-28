"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, MailOpen, MapPin, Music2, VolumeX } from "lucide-react";
import { eventTime, formatDate, type Content } from "@/lib/invitations";
import { useBackgroundMusic } from "./background-music";
import { Countdown } from "./countdown";
import { CopyNumber } from "./copy-number";

export type ThemeProps = {
  content_json: Content;
  guestName: string;
  photos?: string[];
  children?: ReactNode;
  preview?: boolean;
  demo?: boolean;
};

export function InvitationTheme({ content_json: content, guestName, photos = [], children, preview, demo, variant }: ThemeProps & { variant: string }) {
  const [opened, setOpened] = useState(false);
  const bgm = useBackgroundMusic(content.music, 0.55);
  const details = useRef<HTMLElement>(null);
  const { bride, groom, firstEvent } = invitationData(content);
  const picture = photos[0];

  function openInvitation() {
    if (!preview) {
      setOpened(true);
      bgm.play();
    }
    requestAnimationFrame(() => {
      details.current?.focus({ preventScroll: true });
      details.current?.scrollIntoView({ behavior: "instant", block: "start" });
    });
  }

  return <article className={`invitation ${variant}`}>
    {bgm.host}
    {opened && bgm.enabled && <div className="invite-music-controls">
      <button type="button" className="invite-music-btn" aria-label={bgm.playing ? "Jeda musik" : "Putar musik"} onClick={bgm.toggle}>
        {bgm.playing ? <Music2 size={17} /> : <VolumeX size={17} />}
      </button>
    </div>}
    <header className={`invite-cover ${picture ? "invite-cover-photo" : ""}`}>
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element -- signed photo URLs can belong to any configured Supabase host
        <img className="invite-cover-image" src={picture} alt="" />
      )}
      <div className="invite-cover-content">
        <p className="invite-kicker">Undangan Pernikahan</p>
        <h1>{bride} <i>&amp;</i> {groom}</h1>
        {firstEvent?.time && <p>{formatDate(firstEvent.time, content.timezone)}</p>}
        <div className="invite-addressee"><small>Kepada Yth.</small><strong>{guestName || "Bapak / Ibu / Saudara/i"}</strong></div>
        <button className="invite-button" type="button" onClick={openInvitation} aria-expanded={opened || preview}>
          {opened ? <ArrowDown size={16} /> : <MailOpen size={16} />} {opened ? "Lihat Acara" : "Buka Undangan"}
        </button>
      </div>
    </header>
    {(opened || preview) && <section className="invite-details" tabIndex={-1} ref={details}>
      <InvitationDetails content_json={content} guestName={guestName} photos={photos} demo={demo}>{children}</InvitationDetails>
    </section>}
  </article>;
}

export function invitationData(content: Content) {
  const bride = content.bride.name || "Mempelai Wanita";
  const groom = content.groom.name || "Mempelai Pria";
  const events = Object.entries(content.events).map(([key, event]) =>
    ({ ...event, key, time: eventTime(event.date, content.timezone) })).filter((event) => event.time);
  events.sort((a, b) => a.time!.getTime() - b.time!.getTime());
  return { bride, groom, events, firstEvent: events[0] };
}

export function InvitationDetails({ content_json: content, photos = [], children, demo }: ThemeProps) {
  const { bride, groom, firstEvent, events } = invitationData(content);
  return <>
      <div className="invite-section">
        <p className="invite-kicker">Kedua mempelai</p>
        <h2>{bride} &amp; {groom}</h2>
        {content.bride.parents && <p>{content.bride.parents}</p>}
        {content.groom.parents && <p>{content.groom.parents}</p>}
        {firstEvent?.time && <Countdown target={firstEvent.time.getTime()} />}
      </div>
      {events.map((event) => <div className="invite-section" key={event.key}>
        <h2>{event.name}</h2>
        {event.time && <p>{formatDate(event.time, content.timezone, true)}</p>}
        <strong>{event.venue}</strong>
        <p>{event.address}</p>
        {event.mapUrl && <a className="invite-button" href={event.mapUrl} target="_blank" rel="noreferrer"><MapPin size={16} /> Google Maps</a>}
      </div>)}
      {photos.length > 0 && <div className="invite-section">
        <h2>Galeri</h2>
        <div className="invite-gallery">{photos.map((url, index) =>
          // eslint-disable-next-line @next/next/no-img-element -- signed photo URLs can belong to any configured Supabase host
          <img key={`${url}-${index}`} src={url} alt={`Foto mempelai ${index + 1}`} loading="lazy" />)}</div>
      </div>}
      {!!content.accounts.length && <div className="invite-section">
        <h2>Amplop Digital</h2>
        {demo && <p>Rekening fiktif untuk pratinjau. Jangan melakukan transfer.</p>}
        {content.accounts.filter((account) => account.number).map((account, index) => <div className="invite-account" key={index}>
          <strong>{account.bank}</strong><p className="account-number">{account.number}</p><p>{account.holder}</p><CopyNumber number={account.number} />
        </div>)}
      </div>}
      {children}
      <footer className="invite-section"><h2>Terima kasih</h2><p>{bride} &amp; {groom}</p></footer>
  </>;
}
