"use client";

import { useEffect, useState } from "react";

const KEY = "gq-sound";
let ctx: AudioContext | null = null;
let current: HTMLAudioElement | null = null;

export function readMuted() {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  if (!ctx) ctx = new AudioCtx();
  void ctx.resume();
}

function beep(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0) {
  if (!ctx || readMuted()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function sfx(kind: "ok" | "bad" | "coin" | "pop" | "fanfare" | "tap") {
  unlockAudio();
  if (readMuted() || !ctx) return;
  if (kind === "tap") beep(520, 0.06, "sine", 0.03);
  if (kind === "pop") {
    beep(680, 0.08, "triangle", 0.05);
    beep(980, 0.1, "sine", 0.04, 0.03);
  }
  if (kind === "ok") {
    beep(523, 0.09, "sine", 0.05);
    beep(659, 0.1, "sine", 0.05, 0.06);
    beep(784, 0.14, "triangle", 0.04, 0.12);
  }
  if (kind === "bad") beep(180, 0.16, "sine", 0.04);
  if (kind === "coin") {
    beep(880, 0.08, "sine", 0.04);
    beep(1320, 0.12, "triangle", 0.04, 0.05);
  }
  if (kind === "fanfare") {
    beep(392, 0.16, "triangle", 0.05);
    beep(523, 0.18, "sine", 0.05, 0.12);
    beep(659, 0.22, "triangle", 0.05, 0.24);
    beep(784, 0.28, "sine", 0.04, 0.36);
  }
}

export async function playLetter(id: string): Promise<boolean> {
  if (typeof window === "undefined" || readMuted()) return false;
  try {
    unlockAudio();
    current?.pause();
    const audio = new Audio(`/audio/letters/${id}.mp3`);
    current = audio;
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

export function SoundButton() {
  const [muted, setMuted] = useState(false);
  useEffect(() => setMuted(readMuted()), []);
  return (
    <button
      type="button"
      className={`icon-btn ${muted ? "is-off" : ""}`}
      aria-pressed={muted}
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
      onClick={() => {
        const next = !readMuted();
        try {
          localStorage.setItem(KEY, next ? "off" : "on");
        } catch {
          /* ignore private mode */
        }
        setMuted(next);
        if (!next) {
          unlockAudio();
          sfx("tap");
        }
      }}
    >
      {muted ? "Sound off" : "Sound"}
    </button>
  );
}
