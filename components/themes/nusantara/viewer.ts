import * as T from "three";
import { makeCouple } from "./figures";
import type { Tradition } from "./styles";

export function mountViewer(canvas: HTMLCanvasElement, style: Tradition) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setSize(840, 840, false);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2.125, 2.125, 2.125, -2.125, .1, 20);
  camera.position.set(0, 1.99, 8);
  const key = new T.DirectionalLight(0xfff1db, 1.85);
  key.position.set(-3, 5, 4);
  const rim = new T.DirectionalLight(0xffdeab, 2);
  rim.position.set(3, 4, -3);
  const { root, people } = makeCouple(style);
  scene.add(root, key, rim, new T.HemisphereLight(0xfffaff, 0xf9cfbb, 1.85));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let previous = 0;
  let greeting = -5000;
  let rotation = 0;
  let zoom = 1;

  function draw(now: number) {
    frame = 0;
    if (!visible) return;
    const elapsed = Math.min(80, now - previous);
    const smooth = motion.matches ? 1 : 1 - Math.exp(-elapsed / 115);
    const moving = Math.abs(rotation - root.rotation.y) + Math.abs(camera.zoom - zoom) > .001;
    if (!moving && now - previous < 40 && !motion.matches) {
      frame = requestAnimationFrame(draw);
      return;
    }
    previous = now;
    root.rotation.y += (rotation - root.rotation.y) * smooth;
    camera.zoom += (zoom - camera.zoom) * smooth;
    camera.position.y = 1.99 + (camera.zoom - 1) * .85;
    camera.updateProjectionMatrix();
    people.forEach(({ eyes, head, torso }, i) => {
      const phase = now / 1000 + i * 1.8;
      const bow = Math.sin(Math.PI * T.MathUtils.clamp((now - greeting - i * 95) / 1750, 0, 1)) ** 2;
      torso.rotation.x = motion.matches ? 0 : bow * .31;
      head.rotation.x = motion.matches ? 0 : bow * .23 + Math.sin(phase * 1.5) * .021;
      head.rotation.y = motion.matches ? 0 : Math.sin(phase * .74) * .073;
      eyes.scale.y = motion.matches ? 1 : Math.min(1, .07 + Math.abs(phase % 4.1 - 2) * 12);
    });
    renderer.render(scene, camera);
    if (!motion.matches) frame = requestAnimationFrame(draw);
  }
  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  observer.observe(canvas);
  motion.addEventListener("change", wake);
  return {
    update(angle: number, enlarged: boolean) {
      rotation = angle;
      zoom = enlarged ? 1.39 : 1;
      wake();
    },
    greet() { greeting = performance.now(); wake(); },
    dispose() {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", wake);
      observer.disconnect();
      const materials = new Set<T.MeshStandardMaterial>();
      root.traverse((part) => {
        if (part instanceof T.Mesh) {
          part.geometry.dispose();
          materials.add(part.material);
        }
      });
      materials.forEach((material) => { material.map?.dispose(); material.dispose(); });
      renderer.dispose();
    },
  };
}
