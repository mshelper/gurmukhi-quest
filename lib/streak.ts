import { daysBetween } from "./format";

export function nextStreak(input: {
  lastPlayedOn: string | null;
  today: string;
  streak: number;
  shields: number;
}): { streak: number; shields: number; shieldUsed: boolean } {
  if (!input.lastPlayedOn) {
    return { streak: 1, shields: input.shields, shieldUsed: false };
  }
  if (input.lastPlayedOn === input.today) {
    return { streak: input.streak, shields: input.shields, shieldUsed: false };
  }
  const gap = daysBetween(input.lastPlayedOn, input.today);
  if (gap <= 0) {
    return { streak: input.streak, shields: input.shields, shieldUsed: false };
  }
  if (gap === 1) {
    return { streak: input.streak + 1, shields: input.shields, shieldUsed: false };
  }
  if (gap === 2 && input.shields > 0) {
    return { streak: input.streak + 1, shields: input.shields - 1, shieldUsed: true };
  }
  return { streak: 1, shields: input.shields, shieldUsed: false };
}
