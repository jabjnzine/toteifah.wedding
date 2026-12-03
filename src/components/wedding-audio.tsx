"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { wedding } from "@/lib/wedding";

interface WeddingAudioContextValue {
  isPlaying: boolean;
  isLoading: boolean;
  hasError: boolean;
  startFromInvitation: () => void;
  toggleMusic: () => void;
}

const WeddingAudioContext = createContext<WeddingAudioContextValue | null>(null);

export function WeddingAudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const hasMadeChoice = useRef(false);
  const playRequested = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = wedding.music.volume;
    return () => {
      playRequested.current = false;
      audio?.pause();
    };
  }, []);

  const startPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = wedding.music.volume;
    playRequested.current = true;
    setHasError(false);
    setIsLoading(true);

    // Call play directly inside the tap handler to retain browser user activation.
    void audio.play().then(() => {
      if (playRequested.current) setIsLoading(false);
    }).catch(() => {
      // A pause during loading intentionally cancels the pending play request.
      if (!playRequested.current) return;
      playRequested.current = false;
      setIsPlaying(false);
      setIsLoading(false);
      setHasError(true);
    });
  }, []);

  const startFromInvitation = useCallback(() => {
    if (hasMadeChoice.current) return;
    hasMadeChoice.current = true;
    startPlayback();
  }, [startPlayback]);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    hasMadeChoice.current = true;
    if (playRequested.current || !audio.paused) {
      playRequested.current = false;
      audio.pause();
      setIsPlaying(false);
      setIsLoading(false);
    } else {
      startPlayback();
    }
  }, [startPlayback]);

  return <WeddingAudioContext.Provider value={{ isPlaying, isLoading, hasError, startFromInvitation, toggleMusic }}>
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
      onPause={() => { playRequested.current = false; setIsPlaying(false); setIsLoading(false); }}
      onError={() => { playRequested.current = false; setHasError(true); setIsPlaying(false); setIsLoading(false); }}
    />
  </WeddingAudioContext.Provider>;
}

export function useWeddingAudio() {
  const context = useContext(WeddingAudioContext);
  if (!context) throw new Error("Wedding audio controls require WeddingAudioProvider");
  return context;
}
