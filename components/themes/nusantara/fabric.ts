import * as THREE from "three";
import type { Tradition } from "./styles";

export function textile(style: Tradition) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext("2d")!;
  const bugis = style === "bugis-sabbe";
  const minang = style === "minang-pesisir";
  const sunda = style === "sunda-siger";
  pen.fillStyle = bugis ? "#752434" : minang ? "#931227" : sunda ? "#422f25" : "#69351d";
  pen.fillRect(0, 0, 512, 512);
  if (bugis) {
    for (let axis = 0; axis < 2; axis++) {
      for (let x = 0; x < 512; x += 128) {
        pen.fillStyle = "#063b3ec9";
        pen.fillRect(x, 0, 54, 512);
        pen.fillStyle = "#e5b966";
        for (const line of [4, 12, 43, 50, 86, 94]) pen.fillRect(x + line, 0, 3, 512);
      }
      pen.transform(0, 1, 1, 0, 0, 0);
    }
  } else {
    for (let y = -64; y <= 576; y += 64) {
      for (let x = -64; x <= 576; x += 128) {
        pen.save();
        pen.translate(x + (y % 128 ? 64 : 0), y);
        pen.rotate(Math.PI / 4);
        pen.strokeStyle = minang ? "#ffcb61" : "#e7bc80";
        pen.lineWidth = sunda ? 9 : 4;
        pen.strokeRect(-44, -44, 89, sunda ? 0 : 89);
        pen.fillStyle = minang ? "#f9ca67" : "#ffe3a6";
        for (let i = 0; i < 4; i++) {
          pen.rotate(Math.PI / 2);
          pen.beginPath();
          pen.ellipse(0, 19, minang ? 5 : 9, 14, .25, 0, 2 * Math.PI);
          pen.fill();
          pen.fillRect(27, 27, 5, 5);
        }
        pen.restore();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1.5);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
