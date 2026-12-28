"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, HandHeart, MailOpen, Music2, VolumeX, ZoomIn, ZoomOut } from "lucide-react";
import { formatDate } from "@/lib/invitations";
import { InvitationDetails, invitationData, type ThemeProps } from "../invitation";
import { useBackgroundMusic } from "../background-music";
import { traditions, type Tradition } from "./styles";
import type { mountViewer } from "./viewer";
import "./style.css";

export function Nusantara({ styleId, ...props }: ThemeProps & { styleId: Tradition }) {
  const config = traditions[styleId];
  const { bride, groom, firstEvent } = invitationData(props.content_json);
  const [opened, setOpened] = useState(false);
  const bgm = useBackgroundMusic(props.content_json.music, 0.55);
  const [angle, setAngle] = useState(0);
  const [close, setClose] = useState(false);
  const [live, setLive] = useState(false);
  const [greetings, setGreetings] = useState(0);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mountViewer>>(null);
  const current = useRef({ angle, close });
  const base = "/themes/" + styleId;

  useEffect(() => {
    let cancelled = false;
    const element = canvas.current;
    const lost = () => setLive(false);
    const restored = () => setLive(Boolean(viewer.current));
    element?.addEventListener("webglcontextlost", lost);
    element?.addEventListener("webglcontextrestored", restored);
    void import("./viewer").then(({ mountViewer }) => {
      if (cancelled || !canvas.current) return;
      viewer.current = mountViewer(canvas.current, styleId);
      viewer.current?.update(current.current.angle, current.current.close);
      setLive(Boolean(viewer.current));
    }).catch(() => setLive(false));
    return () => {
      cancelled = true;
      element?.removeEventListener("webglcontextlost", lost);
      element?.removeEventListener("webglcontextrestored", restored);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [styleId]);

  useEffect(() => {
    current.current = { angle, close };
    viewer.current?.update(angle, close);
  }, [angle, close]);

  function turn(next: number) {
    setAngle(Math.max(-.88, Math.min(.88, next)));
  }
  function salute() {
    setAngle(0);
    setGreetings((count) => count + 1);
    viewer.current?.greet();
  }

  const view = angle < -.18 ? "left" : angle > .18 ? "right" : "pair";
  return <article className="invitation nusantara" style={{
    "--invite-action": config.ink, "--invite-ink": config.ink, "--invite-tint": config.tint,
  } as CSSProperties}>
    {bgm.host}
    {opened && bgm.enabled && <div className="nus-music">
      <button aria-label={bgm.playing ? "Jeda musik" : "Putar musik"} onClick={bgm.toggle}>
        {bgm.playing ? <Music2 /> : <VolumeX />}
      </button>
    </div>}
    <header>
      <div className="nus-stage" style={{ backgroundImage: "url(" + base + "-stage.webp)" }}>
        <div className="nus-ground" />
        <div className="nus-pair" role="slider" tabIndex={0} aria-label="Putar pasangan" aria-valuemin={-50} aria-valuemax={50}
          aria-valuenow={Math.round(angle * 57)} aria-valuetext={Math.round(angle * 57) + " derajat"}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") turn(angle - .35);
            else if (event.key === "ArrowRight") turn(angle + .35);
            else if (event.key === "Home") turn(0);
            else return;
            event.preventDefault();
          }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, start: angle };
          }}
          onPointerMove={(event) => {
            if (drag.current) turn(drag.current.start + (event.clientX - drag.current.x) * .009);
          }}
          onLostPointerCapture={() => { drag.current = null; }}>
          {!live && <div className={close ? "nus-still close" : "nus-still"} style={{ backgroundImage: "url(" + base + "-" + view + ".webp)" }} />}
          <canvas ref={canvas} hidden={!live} />
        </div>
        <button className="nus-prev" aria-label="Putar ke kiri" onClick={() => turn(angle - .44)} disabled={angle <= -.88}><ChevronLeft /></button>
        <button className="nus-next" aria-label="Putar ke kanan" onClick={() => turn(angle + .44)} disabled={angle >= .88}><ChevronRight /></button>
        {greetings > 0 && <span key={greetings} className="nus-salute" role="status">Salam hangat untuk {props.guestName || "Anda"}</span>}
      </div>
      <div className="nus-tools">
        <button onClick={salute}><HandHeart /> Beri salam</button>
        <button aria-pressed={close} onClick={() => setClose(!close)}>
          {close ? <ZoomOut /> : <ZoomIn />} {close ? "Seluruh badan" : "Lihat dekat"}
        </button>
      </div>
      <div className="nus-title">
        <p className="invite-kicker">Pernikahan kami</p>
        <h1>{bride} <i>&amp;</i> {groom}</h1>
        {firstEvent?.time && <p>{formatDate(firstEvent.time, props.content_json.timezone)}</p>}
        {!opened && <>
          <p className="nus-to">Kepada Yth. <strong>{props.guestName || "Bapak / Ibu / Saudara/i"}</strong></p>
          <button className="invite-button" onClick={() => { setOpened(true); salute(); bgm.play(); }}><MailOpen size={16} /> Buka Undangan</button>
        </>}
      </div>
    </header>
    {(opened || props.preview) && <section className="invite-details">
      <details className="nus-info"><summary>Busana {config.label}</summary><p>{config.detail}</p></details>
      <InvitationDetails {...props} />
    </section>}
  </article>;
}

