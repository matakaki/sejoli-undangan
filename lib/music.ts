import { z } from "zod";

export const musicPresets = [
  { id: "laras", label: "Laras — Instrumen Jawa Lembut", src: "/themes/laras.mp3" },
] as const;

export type MusicMode = "preset" | "youtube" | "url" | "none";

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function extractYoutubeId(raw: string): string | null {
  const value = raw.trim();
  if (!value || !URL.canParse(value)) return null;
  const parsed = new URL(value);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  if (!YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) return null;

  let candidate: string | null = null;
  if (parsed.hostname.toLowerCase() === "youtu.be") {
    candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === "/watch") {
    candidate = parsed.searchParams.get("v");
  } else {
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
      candidate = parts[1] ?? null;
    }
  }

  return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null;
}

export function isDirectAudioUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || !URL.canParse(value)) return false;
  const parsed = new URL(value);
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local")
  ) {
    return false;
  }
  return true;
}

export const musicSchema = z
  .object({
    mode: z.enum(["preset", "youtube", "url", "none"]),
    preset: z.string().trim().max(40),
    url: z.string().trim().max(300),
  })
  .superRefine((val, ctx) => {
    if (val.mode === "youtube" && !extractYoutubeId(val.url)) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Tautan YouTube tidak valid (contoh: https://youtu.be/... atau https://youtube.com/watch?v=...).",
      });
    }
    if (val.mode === "url" && !isDirectAudioUrl(val.url)) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Gunakan tautan audio HTTPS yang valid (contoh: https://cdn.contoh.com/lagu.mp3).",
      });
    }
  });

export type MusicConfig = z.infer<typeof musicSchema>;

export const defaultMusic: MusicConfig = {
  mode: "preset",
  preset: "laras",
  url: "",
};

export type ResolvedMusic =
  | { kind: "none" }
  | { kind: "audio"; src: string; label: string }
  | { kind: "youtube"; videoId: string; label: string };

export function resolveMusic(music?: MusicConfig): ResolvedMusic {
  const cfg = music ?? defaultMusic;
  if (cfg.mode === "none") return { kind: "none" };

  if (cfg.mode === "youtube") {
    const videoId = extractYoutubeId(cfg.url);
    if (videoId) {
      return { kind: "youtube", videoId, label: "YouTube" };
    }
  }

  if (cfg.mode === "url" && isDirectAudioUrl(cfg.url)) {
    return { kind: "audio", src: cfg.url.trim(), label: "Audio Eksternal" };
  }

  const preset =
    musicPresets.find((p) => p.id === cfg.preset) ?? musicPresets[0];
  return { kind: "audio", src: preset.src, label: preset.label };
}
