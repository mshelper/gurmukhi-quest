import type { LetterStat, Question } from "./models";

export function letterWeight(stat: LetterStat | undefined): number {
  if (!stat) return 1;
  const bonus = stat.lastCorrect === false ? 3 : 0;
  const ease = Math.min(stat.correctStreak, 4) * 0.45;
  return Math.max(0.3, 1 + stat.incorrect * 1.6 + bonus - ease);
}

export function starsForPercent(percent: number): number {
  if (percent >= 95) return 3;
  if (percent >= 88) return 2;
  if (percent >= 80) return 1;
  return 0;
}

export function passesCheck(correct: number, total: number): boolean {
  if (total <= 0) return false;
  return correct * 5 >= total * 4;
}

export function scoreAnswers(
  questions: Question[],
  answers: { questionId: string; choiceId: string }[],
): {
  flags: boolean[];
  perLetter: { letterId: string; correct: boolean }[];
  correct: number;
  total: number;
} {
  const flags: boolean[] = [];
  const perLetter: { letterId: string; correct: boolean }[] = [];
  for (const question of questions) {
    const answer = answers.find((item) => item.questionId === question.id);
    const correct = Boolean(answer && answer.choiceId === question.targetId);
    flags.push(correct);
    perLetter.push({ letterId: question.targetId, correct });
  }
  return {
    flags,
    perLetter,
    correct: flags.filter(Boolean).length,
    total: questions.length,
  };
}

export function comboCoins(flags: boolean[], perCorrect: number, comboBonus: number): { coins: number; best: number } {
  let coins = 0;
  let combo = 0;
  let best = 0;
  for (const ok of flags) {
    if (ok) {
      combo += 1;
      best = Math.max(best, combo);
      coins += perCorrect;
      if (comboBonus && combo % 3 === 0) coins += comboBonus;
    } else {
      combo = 0;
    }
  }
  return { coins, best };
}

export function updateStats(
  stats: LetterStat[],
  events: { letterId: string; correct: boolean }[],
  nowIso: string,
): LetterStat[] {
  const map = new Map(stats.map((stat) => [stat.letterId, { ...stat }]));
  for (const event of events) {
    const row = map.get(event.letterId) ?? {
      letterId: event.letterId,
      correct: 0,
      incorrect: 0,
      correctStreak: 0,
      lastCorrect: null,
      updatedAt: nowIso,
    };
    if (event.correct) {
      row.correct += 1;
      row.correctStreak += 1;
      row.lastCorrect = true;
    } else {
      row.incorrect += 1;
      row.correctStreak = 0;
      row.lastCorrect = false;
    }
    row.updatedAt = nowIso;
    map.set(event.letterId, row);
  }
  return [...map.values()];
}
