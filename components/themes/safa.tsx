"use client";

import { invitationData, type ThemeProps } from "./invitation";
import { WeddingStory } from "./wedding-story";
import "./safa.css";

const parts = [
  { shot: "gate", seconds: 6 },
  { shot: "devotion", seconds: 6 },
  { shot: "roses", seconds: 8 },
  { shot: "aisle", seconds: 6 },
  { shot: "together", seconds: 7 },
  { shot: "bride", seconds: 7 },
  { shot: "groom", seconds: 7 },
  { shot: "banquet", seconds: 7 },
  { shot: "blessing", seconds: 7 },
  { shot: "dome", seconds: 7 },
  { shot: "makkah", seconds: 9 },
  { shot: "farewell", seconds: 0 },
];

function Courtyard() {
  return <div className="safa-film" aria-hidden="true">
    <div className="safa-portrait" />
    <div className="safa-path" />
    <div className="safa-gate" />
    <div className="safa-devotion" />
    <div className="safa-dome" />
    <div className="safa-makkah" />
  </div>;
}

export function Safa(props: ThemeProps) {
  const { bride, groom } = invitationData(props.content_json);
  return <WeddingStory {...props} parts={parts} names={bride + " & " + groom} Scene={Courtyard} variant="safa" />;
}
