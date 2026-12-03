"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { wedding } from "@/lib/wedding";

interface WeddingAudioContextValue {
  isPlaying: boolean;
  isLoading: boolean;
  hasError: boolean;
  toggleMusic: () => void;
}

const WeddingAudioContext = createContext<WeddingAudioContextValue | null>(null);

export function WeddingAudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const hasUsedMusicButton = useRef(false);
  const playAttempt = useRef(0);
  const playRequested = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const startPlayback = useCallback((source: "automatic" | "manual") => {
    const audio = audioRef.current;
    if (!audio) return;
    const attempt = ++playAttempt.current;
    audio.volume = wedding.music.volume;
    playRequested.current = true;
    setHasError(false);
    setIsLoading(true);

    // When triggered by a tap, call play while the user gesture is still active.
    void audio.play().then(() => {
      if (attempt === playAttempt.current) setIsLoading(false);
    }).catch((error: unknown) => {
      if (attempt !== playAttempt.current) return;
      playRequested.current = false;
      setIsPlaying(false);
      setIsLoading(false);
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setHasError(source === "manual" || !blocked);
    });
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    function startOnPageClick(event: MouseEvent) {
      if (!event.isTrusted || hasUsedMusicButton.current || !audio?.paused) return;
      if (event.target instanceof Element && event.target.closest("[data-wedding-music-control]")) return;
      startPlayback("automatic");
    }

    document.addEventListener("click", startOnPageClick, true);
    startPlayback("automatic");

    return () => {
      document.removeEventListener("click", startOnPageClick, true);
      playAttempt.current++;
      playRequested.current = false;
      audio.pause();
    };
  }, [startPlayback]);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    hasUsedMusicButton.current = true;
    if (playRequested.current || !audio.paused) {
      playAttempt.current++;
      playRequested.current = false;
      audio.pause();
      setIsPlaying(false);
      setIsLoading(false);
    } else {
      startPlayback("manual");
    }
  }, [startPlayback]);

  return <WeddingAudioContext.Provider value={{ isPlaying, isLoading, hasError, toggleMusic }}>
    {children}
    <audio
      ref={audioRef}
      src={wedding.music.src}
      preload="none"
      loop
      aria-hidden="true"
      onPlay={() => { setIsPlaying(true); setHasError(false); }}
      onPlaying={() => { setIsPlaying(true); setIsLoading(false); }}
      onWaiting={() => { if (playRequested.current) setIsLoading(true); }}
      onPause={(event) => {
        if (!event.currentTarget.paused) return;
        playRequested.current = false;
        setIsPlaying(false);
        setIsLoading(false);
      }}
      onError={() => { playRequested.current = false; setHasError(true); setIsPlaying(false); setIsLoading(false); }}
    />
  </WeddingAudioContext.Provider>;
}

export function useWeddingAudio() {
  const context = useContext(WeddingAudioContext);
  if (!context) throw new Error("Wedding audio controls require WeddingAudioProvider");
  return context;
}
