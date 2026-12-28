"use client";

import { useEffect, useRef } from "react";
import { tweenFilm } from "./film-motion";
import { invitationData, type ThemeProps } from "./invitation";
import { WeddingStory, type StoryPart } from "./wedding-story";

// Depth is measured from the entrance. The near arch passes the lens first.
const shots = {
  cover: [0, 0],
  walk: [17, 0],
  names: [36, 0],
  promise: [55, 0],
  bride: [86, 11],
  groom: [86, -11],
  ceremony: [123, 0],
  reception: [139, 0],
  blessing: [57, 0],
  etiquette: [12, 0],
  prayer: [0, 0],
} as const;
type Shot = keyof typeof shots;


function Aisle({ shot, paused }: { shot: Shot; paused: boolean }) {
  const scene = useRef<HTMLDivElement>(null);
  const camera = useRef({ depth: 0, pan: 0, walk: 0, pair: 1, prayer: 0 });
  const previous = useRef<Shot>("cover");
  useEffect(() => {
    const root = scene.current;
    if (!root) return;
    if (paused && previous.current === shot) return;
    previous.current = shot;
    const [depth, pan] = shots[shot];
    const from = { ...camera.current };
    const duration = paused ? 1350 : Math.min(5100, 3100 + Math.abs(from.depth - depth) * 24);
    return tweenFilm(duration, ease => {
      const mix = (a: number, b: number) => a + (b - a) * ease;
      const state = camera.current;
      state.depth = mix(from.depth, depth);
      state.pan = mix(from.pan, pan);
      // Fade out the first view before revealing the other side of the couple.
      const fade = (value: number, visible: boolean) => visible
        ? value + (1 - value) * Math.max(0, ease * 2 - 1)
        : value * Math.max(0, 1 - ease * 2);
      state.walk = fade(from.walk, shot === "walk");
      state.pair = fade(from.pair, !["walk", "ceremony", "reception"].includes(shot));
      state.prayer = mix(from.prayer, Number(shot === "prayer"));
      root.style.setProperty("--depth", String(state.depth));
      root.style.setProperty("--pan", String(state.pan));
      root.style.setProperty("--walk", String(state.walk));
      root.style.setProperty("--pair", String(state.pair));
      root.style.setProperty("--prayer", String(state.prayer));
    });
  }, [shot, paused]);
  return <div className="aisle" ref={scene} aria-hidden="true">
    <div className="aisle-hall" />
    <div className="aisle-arch far" />
    <div className="aisle-pair" />
    <div className="aisle-walk" />
    <div className="aisle-arch near" />
    <div className="aisle-prayer" />
  </div>;
}

const parts: StoryPart<Shot>[] = [
  { shot: "walk", seconds: 9 },
  { shot: "names", seconds: 9 },
  { shot: "promise", seconds: 8 },
  { shot: "bride", seconds: 8 },
  { shot: "groom", seconds: 8 },
  { shot: "blessing", seconds: 9 },
  { shot: "etiquette", seconds: 9 },
  { shot: "prayer", seconds: 0 },
];

export function Serambi(props: ThemeProps) {
  const { bride, groom } = invitationData(props.content_json);
  return <WeddingStory<Shot> {...props} parts={parts} names={bride + " & " + groom}
    Scene={Aisle} variant="serambi-sakinah" />;
}
