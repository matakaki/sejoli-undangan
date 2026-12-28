"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { mountStory } from "./story3d/viewer";
import { fadeCover } from "./film-motion";
import { Box, ChevronDown, ChevronLeft, ChevronRight, Music2, Pause, Play, RotateCcw, VolumeX } from "lucide-react";
import { InvitationDetails, type ThemeProps } from "./invitation";
import "./serambi.css";

export type StoryPart<T extends string> = {
  shot: T; seconds: number;
};

export function WeddingStory<T extends string>({ parts, names, Scene, variant, ...props }: ThemeProps & {
  parts: StoryPart<T>[];
  names: string;
  Scene: ComponentType<{ shot: T | "cover"; paused: boolean }>;
  variant: string;
}) {
  const { guestName, preview } = props;
  const [index, setIndex] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"loading"|"3d"|"light"|"unavailable">("loading");
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mountStory>>(undefined);
  const music = useRef<HTMLAudioElement>(null);
  const resumeMusic = useRef(false);
  const details = useRef<HTMLElement>(null);
  const stage = useRef<HTMLElement>(null);
  const current = Math.min(index, parts.length - 1);
  const part = parts[current];
  const last = current === parts.length - 1;
  const shot = part?.shot ?? "cover";
  const enabled = !!part && mode !== "unavailable";
  const active = mode === "3d";
  useEffect(() => {
    if (!enabled || !canvas.current) return;
    const node = canvas.current;
    let cancelled = false;
    function fallback() {
      if (!cancelled) setMode("unavailable");
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void import("./story3d/viewer").then(({ mountStory }) => {
      if (cancelled) return;
      viewer.current = mountStory(node, variant, fallback, () => {
        if (!cancelled) setMode("3d");
      });
    }).catch(fallback);
    return () => {
      cancelled = true;
      viewer.current?.dispose();
      viewer.current = undefined;
    };
  }, [enabled, variant]);
  useEffect(() => {
    viewer.current?.update(shot, paused || mode === "light", part?.seconds ?? 0);
  }, [shot, paused, mode, part?.seconds]);
  useEffect(() => {
    // Preserve the exact zoom at pause. A manual step gets its own short blend.
    const layers = stage.current?.querySelectorAll(".safa-film > div, .takdir-album > div");
    layers?.forEach(layer => layer.getAnimations().forEach(animation => {
      if (typeof CSSTransition === "undefined" || !(animation instanceof CSSTransition) ||
        !["transform","transform-origin"].includes(animation.transitionProperty)) return;
      if (paused) animation.pause();
      else if (animation.playState === "paused") animation.play();
    }));
  }, [paused]);
  function play() {
    if (!music.current) return;
    music.current.volume = 0.5;
    void music.current.play().catch(() => setPlaying(false));
  }
  function jump(next: number) {
    const audio = music.current;
    if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      const seconds = parts.slice(0, next).reduce((total, item) => total + item.seconds, 0);
      audio.currentTime = seconds % audio.duration;
    }
    if (next === parts.length - 1 || (next === 0 && last)) {
      setPaused(false);
      if (resumeMusic.current) play();
      resumeMusic.current = false;
    }
    setIndex(next);
  }
  function togglePause() {
    if (!paused) {
      resumeMusic.current = playing;
      music.current?.pause();
    } else {
      if (resumeMusic.current) play();
      resumeMusic.current = false;
    }
    setPaused(!paused);
  }
  function showDetails() {
    const section = details.current;
    if (!section) return;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <article className={"invitation serambi " + variant}>
    <audio ref={music} src="/themes/laras.mp3" preload="none" loop onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    {part && <div className="serambi-controls">
      {(active || mode === "light") && <button type="button" aria-label="Mode 3D" aria-pressed={active}
        title={active ? "Gunakan mode ringan" : "Gunakan mode 3D"}
        onClick={() => setMode(active ? "light" : "3d")}><Box /></button>}
      <button type="button" aria-label={playing ? "Jeda musik" : "Putar musik"} onClick={() => {
        resumeMusic.current = false;
        if (playing) music.current?.pause();
        else play();
      }}>
        {playing ? <Music2 /> : <VolumeX />}
      </button>
      {!last && <button type="button" className="serambi-pause" aria-label={paused ? "Lanjutkan animasi" : "Jeda animasi"} onClick={togglePause}>
        {paused ? <Play /> : <Pause />}
      </button>}
    </div>}
    <header ref={stage} className="serambi-stage" data-shot={shot} data-paused={paused} data-film={active}>
      <Scene shot={shot} paused={paused} />
      {enabled && <canvas className="story-film" ref={canvas} aria-hidden="true" />}
      {!part ? <div className="serambi-cover">
        <p className="invite-kicker">Undangan pernikahan</p>
        <h1>{names}</h1>
        <div className="serambi-guest">Kepada Yth.<strong>{guestName || "Bapak / Ibu / Saudara/i"}</strong></div>
        <button className="invite-button" type="button" onClick={() => { play(); fadeCover(stage.current, () => setIndex(0)); }}>Buka Undangan</button>
      </div> : <>
        <h1 className="film-title">{names}</h1>
        <nav className="serambi-nav" aria-label="Urutan undangan">
          <div className="serambi-progress" aria-hidden="true">
            {parts.map((item, i) => <span key={item.shot} className={i < current || last ? "done" : ""}>
              {i === current && !last && <i style={{ animationDuration: item.seconds + "s" }} onAnimationEnd={() => setIndex(current + 1)} />}
            </span>)}
          </div>
          <button type="button" aria-label="Sebelumnya" disabled={!current} onClick={() => jump(current - 1)}><ChevronLeft /></button>
          <button type="button" aria-label="Gulir ke detail undangan" onClick={showDetails}><ChevronDown /></button>
          {last ? <button type="button" aria-label="Putar ulang" onClick={() => jump(0)}><RotateCcw /></button> :
            <button type="button" aria-label="Berikutnya" onClick={() => jump(current + 1)}><ChevronRight /></button>}
        </nav>
      </>}
    </header>
    {(part || preview) && <section ref={details} className="invite-details" tabIndex={-1}><InvitationDetails {...props}>
      <div className="invite-section">
        <h2>Doa pernikahan</h2>
        <p lang="ar" dir="rtl" className="film-prayer">بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ</p>
        <p>Semoga Allah melimpahkan berkah kepada kalian dan menyatukan kalian berdua dalam kebaikan.</p>
      </div>
      {props.children}
    </InvitationDetails></section>}
  </article>;
}
