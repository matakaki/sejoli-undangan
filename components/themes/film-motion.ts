// Opening must start audio inside the click handler. Only defer the visual swap.
export function fadeCover(stage: HTMLElement | null, open: () => void) {
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return open();
  if (stage.dataset.opening) return;
  stage.dataset.opening = "true";
  const items = stage.querySelectorAll<HTMLElement>(".serambi-cover,.temple-title,.temple-actions");
  const fades = Array.from(items, item => item.animate(
    [{ opacity: 1 }, { opacity: 0, translate: "0 6px" }],
    { duration: 420, easing: "ease-in-out", fill: "forwards" }
  ));
  void Promise.allSettled(fades.map(fade => fade.finished)).then(() => {
    if (stage.isConnected) open();
  });
}

// A slow frame must not advance the camera by the whole time spent in a background tab.
export function tweenFilm(duration: number, render: (progress: number) => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    render(1);
    return;
  }
  let previous = 0, elapsed = 0, frame = 0;
  function move(time: number) {
    if (previous) elapsed += Math.min(50, time - previous);
    previous = time;
    const t = Math.min(1, elapsed / duration);
    render(t ** 3 * (10 - 15 * t + 6 * t * t));
    if (t < 1) frame = requestAnimationFrame(move);
  }
  frame = requestAnimationFrame(move);
  return () => cancelAnimationFrame(frame);
}
