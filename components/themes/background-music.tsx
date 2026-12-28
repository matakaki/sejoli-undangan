"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { resolveMusic, type MusicConfig } from "@/lib/music";

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYoutubeApi(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error("YouTube IFrame API gagal dimuat."));
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("Gagal memuat script YouTube."));
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export function useBackgroundMusic(music?: MusicConfig, volume = 0.65) {
  const resolved = useMemo(() => resolveMusic(music), [music]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const pendingPlayRef = useRef(false);
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ytContainerId = `yt-bgm-${reactId}`;

  const sourceKey =
    resolved.kind === "none"
      ? "none"
      : resolved.kind === "youtube"
        ? `yt:${resolved.videoId}`
        : `audio:${resolved.src}`;

  const [state, setState] = useState<{
    key: string;
    playing: boolean;
    error: string | null;
  }>({ key: sourceKey, playing: false, error: null });

  const playing = state.key === sourceKey && state.playing;
  const error = state.key === sourceKey ? state.error : null;

  // Setup / teardown YouTube player when resolved source is YouTube
  useEffect(() => {
    if (resolved.kind !== "youtube") {
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
      return;
    }

    let cancelled = false;

    void loadYoutubeApi()
      .then((YT) => {
        if (cancelled) return;
        ytPlayerRef.current?.destroy();
        ytPlayerRef.current = new YT.Player(ytContainerId, {
          height: 1,
          width: 1,
          videoId: resolved.videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            loop: 1,
            playlist: resolved.videoId,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: (event) => {
              event.target.setVolume(Math.round(volume * 100));
              if (pendingPlayRef.current) {
                pendingPlayRef.current = false;
                event.target.playVideo();
              }
            },
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) {
                setState({ key: sourceKey, playing: true, error: null });
              } else if (event.data === YT.PlayerState.PAUSED) {
                setState({ key: sourceKey, playing: false, error: null });
              } else if (event.data === YT.PlayerState.ENDED) {
                event.target.seekTo(0, true);
                event.target.playVideo();
              }
            },
            onError: () => {
              setState({
                key: sourceKey,
                playing: false,
                error:
                  "Video YouTube ini tidak mengizinkan pemutaran di situs lain (embed dibatasi). Coba tautan YouTube lain atau gunakan lagu bawaan.",
              });
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            key: sourceKey,
            playing: false,
            error: "Pemutar YouTube gagal dimuat.",
          });
        }
      });

    return () => {
      cancelled = true;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
    };
  }, [resolved, sourceKey, volume, ytContainerId]);

  const play = useCallback(() => {
    setState({ key: sourceKey, playing: false, error: null });
    if (resolved.kind === "none") return;

    if (resolved.kind === "youtube") {
      if (ytPlayerRef.current) {
        ytPlayerRef.current.setVolume(Math.round(volume * 100));
        ytPlayerRef.current.playVideo();
      } else {
        pendingPlayRef.current = true;
      }
      return;
    }

    const track = audioRef.current;
    if (!track) return;
    track.volume = volume;
    void track.play().catch(() => {
      setState({
        key: sourceKey,
        playing: false,
        error: "Audio gagal diputar. Pastikan tautan audio dapat diakses publik.",
      });
    });
  }, [resolved, sourceKey, volume]);

  const pause = useCallback(() => {
    pendingPlayRef.current = false;
    if (resolved.kind === "youtube") {
      ytPlayerRef.current?.pauseVideo();
      setState({ key: sourceKey, playing: false, error: null });
      return;
    }
    audioRef.current?.pause();
    setState({ key: sourceKey, playing: false, error: null });
  }, [resolved, sourceKey]);

  const toggle = useCallback(() => {
    if (playing) pause();
    else play();
  }, [playing, pause, play]);

  const restart = useCallback(() => {
    if (resolved.kind === "youtube") {
      ytPlayerRef.current?.seekTo(0, true);
      if (playing) ytPlayerRef.current?.playVideo();
      return;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  }, [resolved, playing]);

  const host =
    resolved.kind === "none" ? null : resolved.kind === "youtube" ? (
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: "none",
          overflow: "hidden",
          bottom: 0,
          left: 0,
        }}
      >
        <div id={ytContainerId} />
      </div>
    ) : (
      <audio
        ref={audioRef}
        src={resolved.src}
        preload="none"
        loop
        onPlaying={() => {
          setState({ key: sourceKey, playing: true, error: null });
        }}
        onPause={() => setState({ key: sourceKey, playing: false, error: null })}
        onError={() => {
          setState({
            key: sourceKey,
            playing: false,
            error: "File audio dari tautan tersebut tidak dapat diputar.",
          });
        }}
      />
    );

  return {
    enabled: resolved.kind !== "none",
    playing,
    error,
    play,
    pause,
    toggle,
    restart,
    host,
  };
}
