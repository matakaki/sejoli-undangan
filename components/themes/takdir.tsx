"use client";

import { invitationData, type ThemeProps } from "./invitation";
import { WeddingStory } from "./wedding-story";
import "./takdir.css";

// The album and pilgrimage stay illustrated. Between them the camera travels
// through the venue. Each 3D shot has a corresponding lightweight still.
const sequence = [
  ["sunset", 6, "senja"],
  ["family", 6, "keluarga"],
  ["devotion", 6, "doa"],
  ["steps", 6, "langkah"],
  ["entrance", 7, "lorong"],
  ["aisle", 6, "beranda"],
  ["together", 6, "portrait"],
  ["groom", 6, "pelaminan"],
  ["bride", 6, "pelaminan"],
  ["farewell", 7, "portrait"],
  ["retreat", 7, "lorong"],
  ["makkah", 8, "makkah"],
  ["arrival", 0, "akhir"],
] as const;
type Shot = typeof sequence[number][0] | "cover";
const parts = sequence.map(([shot, seconds]) => ({ shot, seconds }));
const images = [...new Set(sequence.map(([, , image]) => image))];

function Album({ shot }: { shot: Shot }) {
  const image = sequence.find(([key]) => key === shot)?.[2] ?? "portrait";
  const illustrated = ["cover", "sunset", "family", "devotion", "steps", "makkah", "arrival"].includes(shot);
  return <div className="takdir-album" data-illustrated={illustrated} aria-hidden="true">
    {images.map(name => <div key={name} data-image={name} data-current={name === image}
      style={{ backgroundImage: "url(/themes/takdir" + (name === "portrait" ? "" : "-" + name) + ".webp)" }} />)}
  </div>;
}

export function Takdir(props: ThemeProps) {
  const { bride, groom } = invitationData(props.content_json);
  return <WeddingStory {...props} parts={parts} names={bride + " & " + groom} Scene={Album} variant="takdir" />;
}
