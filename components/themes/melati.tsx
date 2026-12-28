"use client";

import { useEffect, useRef } from "react";
import { tweenFilm } from "./film-motion";
import { invitationData, type ThemeProps } from "./invitation";
import { WeddingStory, type StoryPart } from "./wedding-story";
import "./melati.css";

// Camera positions in hundredths of the stage width, relative to the garden entrance.
const positions = {
  cover: [40, 0], welcome: [0, 10], verse: [15, 0], together: [43, 0],
  bride: [68, 5], groom: [68, -7], ceremony: [98, 0], reception: [122, 0],
  blessing: [83, 0], manners: [62, 28], farewell: [37, 0], return: [0, 10],
} as const;
type Shot = keyof typeof positions;

function Garden({ shot, paused }: { shot: Shot; paused: boolean }) {
  const garden = useRef<HTMLDivElement>(null);
  const camera = useRef({ z: positions.cover[0] as number, x: 0, shot: "cover" as Shot });
  useEffect(() => {
    const plane = garden.current;
    if (!plane || (paused && camera.current.shot === shot)) return;
    const from = { ...camera.current };
    const [z, x] = positions[shot];
    camera.current.shot = shot;
    const duration = paused ? 1350 : Math.min(5200, 3200 + Math.abs(z - from.z) * 42);
    return tweenFilm(duration, ease => {
      camera.current.z = from.z + (z - from.z) * ease;
      camera.current.x = from.x + (x - from.x) * ease;
      plane.style.setProperty("--z", String(camera.current.z));
      plane.style.setProperty("--x", String(camera.current.x));
    });
  }, [paused, shot]);
  return <div className="melati-garden" ref={garden} aria-hidden="true">
    <div className="melati-lawn" />
    <div className="melati-gate distant" />
    <div className="melati-pair" />
    <div className="melati-gate entrance" />
  </div>;
}

const parts: StoryPart<Shot>[] = [
  { shot: "welcome", seconds: 9 },
  { shot: "verse", seconds: 9 },
  { shot: "together", seconds: 8 },
  { shot: "bride", seconds: 8 },
  { shot: "groom", seconds: 8 },
  { shot: "blessing", seconds: 9 },
  { shot: "farewell", seconds: 9 },
  { shot: "return", seconds: 0 },
];

export function Melati(props: ThemeProps) {
  const { bride, groom } = invitationData(props.content_json);
  return <WeddingStory<Shot> {...props} parts={parts} names={bride + " & " + groom}
    Scene={Garden} variant="melati" />;
}
