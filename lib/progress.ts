import { randomUUID } from "crypto";
import { PRACTICE_BREAKS, SEGMENTS } from "./curriculum";
import { todayInTz } from "./format";
import type { LetterStat, LevelEvent, Student } from "./models";
import { comboCoins, passesCheck, starsForPercent, updateStats } from "./score";
import { nextStreak } from "./streak";

export type ActivityKind = "teach" | "practice" | "check";

export type ActivityResult = {
  student: Student;
  stats: LetterStat[];
  event: LevelEvent;
  correct: number;
  total: number;
  percent: number;
  coinsAwarded: number;
  starsAwarded: number;
  bestCombo: number;
  passed: boolean;
  shieldUsed: boolean;
  hatched: boolean;
  chestCoins: number;
  shieldGranted: boolean;
  missedLetterIds: string[];
  sessionBreak: boolean;
  advanced: boolean;
};

export function applyActivity(input: {
  student: Student;
  stats: LetterStat[];
  kind: ActivityKind;
  segmentId: string;
  correctFlags: boolean[];
  perLetter: { letterId: string; correct: boolean }[];
  now?: Date;
  durationMs?: number;
  rng?: () => number;
}): ActivityResult {
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();
  const rng = input.rng ?? Math.random;
  const student: Student = { ...input.student };
  const wasPassed = student.level1Passed;
  const firstPlay = !wasPassed && SEGMENTS[student.level1Segment]?.id === input.segmentId;
  const stats = updateStats(input.stats, input.perLetter, nowIso);
  const correct = input.correctFlags.filter(Boolean).length;
  const total = input.correctFlags.length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const passed = input.kind === "check" && passesCheck(correct, total);
  const today = todayInTz(student.tz || "UTC", now);
  const streak = nextStreak({
    lastPlayedOn: student.lastPlayedOn,
    today,
    streak: student.streak,
    shields: student.streakShields,
  });
  student.streak = streak.streak;
  student.streakShields = streak.shields;
  student.lastPlayedOn = today;
  student.lastPlayedAt = nowIso;

  let coinsAwarded = 0;
  let starsAwarded = 0;
  let bestCombo = 0;
  let chestCoins = 0;
  let shieldGranted = false;
  let hatched = false;
  let advanced = false;

  if (input.kind === "teach" && firstPlay) {
    coinsAwarded = 5;
  } else if (input.kind === "practice" && firstPlay) {
    const combo = comboCoins(input.correctFlags, 4, 3);
    coinsAwarded = combo.coins;
    bestCombo = combo.best;
  } else if (input.kind === "check" && passed && !wasPassed) {
    const combo = comboCoins(input.correctFlags, 8, 0);
    coinsAwarded = combo.coins + 15;
    bestCombo = combo.best;
    const earned = starsForPercent(percent);
    starsAwarded = Math.max(0, earned - student.level1Stars);
    student.level1Stars = Math.max(student.level1Stars, earned);
    if (!student.chestOpened) {
      student.chestOpened = true;
      chestCoins = 20 + Math.floor(rng() * 31);
      coinsAwarded += chestCoins;
      if (student.streakShields < 1) {
        student.streakShields += 1;
        shieldGranted = true;
      }
    }
    if (student.companionStage === "egg") {
      student.companionStage = "hatchling";
      hatched = true;
    }
    student.level1Passed = true;
    student.highestLevel = Math.max(student.highestLevel, 2);
    student.level1Segment = SEGMENTS.length;
    advanced = true;
  } else if (input.kind === "check" && !passed && !wasPassed && student.level1BestPercent === 0) {
    coinsAwarded = 8;
  } else if (input.kind === "check" && passed) {
    const earned = starsForPercent(percent);
    starsAwarded = Math.max(0, earned - student.level1Stars);
    student.level1Stars = Math.max(student.level1Stars, earned);
  }

  if (input.kind === "check") {
    student.level1BestPercent = Math.max(student.level1BestPercent, percent);
  }
  if (firstPlay && input.kind !== "check") {
    student.level1Segment += 1;
    advanced = true;
  }

  student.coins += coinsAwarded;
  student.stars += starsAwarded;

  const missedLetterIds = [...new Set(input.perLetter.filter((item) => !item.correct).map((item) => item.letterId))];
  const durationMs = Math.max(0, Math.min(15 * 60 * 1000, Math.round(input.durationMs ?? 0)));

  return {
    student,
    stats,
    event: {
      id: randomUUID(),
      studentId: student.id,
      segmentId: input.segmentId,
      correct,
      total,
      stars: starsAwarded,
      coins: coinsAwarded,
      durationMs,
      createdAt: nowIso,
    },
    correct,
    total,
    percent,
    coinsAwarded,
    starsAwarded,
    bestCombo,
    passed,
    shieldUsed: streak.shieldUsed,
    hatched,
    chestCoins,
    shieldGranted,
    missedLetterIds,
    sessionBreak: firstPlay && PRACTICE_BREAKS.has(input.segmentId),
    advanced,
  };
}
