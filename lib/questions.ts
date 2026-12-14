import { CONFUSABLES, LETTERS, SEGMENTS, letterById, type Segment } from "./curriculum";
import type { LetterStat, Question } from "./models";
import { letterWeight } from "./score";

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function weightedPick(pool: string[], stats: LetterStat[], rng: () => number): string {
  const weights = pool.map((id) => letterWeight(stats.find((stat) => stat.letterId === id)));
  let roll = rng() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function pickDistractors(target: string, pool: string[], count: number, rng: () => number): string[] {
  const confusers = (CONFUSABLES[target] ?? []).filter((id) => id !== target && pool.includes(id));
  const rest = pool.filter((id) => id !== target && !confusers.includes(id));
  const bag = shuffle([...confusers, ...confusers, ...rest], rng);
  const picked: string[] = [];
  for (const id of bag) {
    if (picked.includes(id)) continue;
    picked.push(id);
    if (picked.length === count) break;
  }
  return picked;
}

function makeQuestion(mode: Question["mode"], targetId: string, choiceIds: string[], index: number): Question {
  const target = letterById(targetId);
  if (!target) throw new Error("Unknown letter in question.");
  return {
    id: `q${index}-${targetId}`,
    mode,
    targetId,
    promptName: target.name,
    audio: `/audio/letters/${targetId}.mp3`,
    choices: choiceIds.map((id) => {
      const letter = letterById(id);
      if (!letter) throw new Error("Unknown choice letter.");
      return { id, glyph: letter.glyph };
    }),
  };
}

function buildCheck(stats: LetterStat[], rng: () => number): Question[] {
  const ids = LETTERS.map((letter) => letter.id);
  const chosen = [...ids];
  const ranked = [...ids].sort(
    (a, b) =>
      letterWeight(stats.find((stat) => stat.letterId === b)) -
      letterWeight(stats.find((stat) => stat.letterId === a)),
  );
  const hardest = ranked[0];
  const easiest = ranked[ranked.length - 1];
  if (
    hardest &&
    easiest &&
    hardest !== easiest &&
    letterWeight(stats.find((stat) => stat.letterId === hardest)) >= 4
  ) {
    const index = chosen.indexOf(easiest);
    if (index >= 0) chosen[index] = hardest;
  }
  return shuffle(chosen, rng).map((id, index) => {
    const mode: Question["mode"] = index % 2 === 0 ? "pop" : "name";
    const distractors = pickDistractors(id, ids, 3, rng);
    return makeQuestion(mode, id, shuffle([id, ...distractors], rng), index);
  });
}

export function buildQuestions(segment: Segment, stats: LetterStat[], rng: () => number = Math.random): Question[] {
  if (segment.type === "teach") return [];
  if (segment.type === "check") return buildCheck(stats, rng);
  const questions: Question[] = [];
  for (let i = 0; i < segment.rounds; i += 1) {
    const targetId = weightedPick(segment.pool, stats, rng);
    const distractors = pickDistractors(targetId, segment.distractorPool, segment.choiceCount - 1, rng);
    const mode: Question["mode"] = segment.type === "pop" ? "pop" : "catch";
    questions.push(makeQuestion(mode, targetId, shuffle([targetId, ...distractors], rng), i));
  }
  return questions;
}

export function segmentIndex(id: string): number {
  return SEGMENTS.findIndex((segment) => segment.id === id);
}
