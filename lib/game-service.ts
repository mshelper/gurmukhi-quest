import "server-only";
import { randomUUID } from "crypto";
import { letterById, SEGMENTS, segmentById } from "./curriculum";
import type { Student } from "./models";
import { applyActivity } from "./progress";
import { buildQuestions } from "./questions";
import { scoreAnswers } from "./score";
import type { Store } from "./store/memory";

export type ProgressView = {
  coinsAwarded: number;
  starsAwarded: number;
  bestCombo: number;
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  shieldUsed: boolean;
  hatched: boolean;
  chestCoins: number;
  shieldGranted: boolean;
  missed: { id: string; glyph: string; name: string }[];
  sessionBreak: boolean;
  coins: number;
  stars: number;
  streak: number;
  shields: number;
  segmentIndex: number;
  levelPassed: boolean;
  companionStage: Student["companionStage"];
  nextTitle: string | null;
};

function viewFrom(result: ReturnType<typeof applyActivity>): ProgressView {
  const next = SEGMENTS[result.student.level1Segment];
  return {
    coinsAwarded: result.coinsAwarded,
    starsAwarded: result.starsAwarded,
    bestCombo: result.bestCombo,
    correct: result.correct,
    total: result.total,
    percent: result.percent,
    passed: result.passed,
    shieldUsed: result.shieldUsed,
    hatched: result.hatched,
    chestCoins: result.chestCoins,
    shieldGranted: result.shieldGranted,
    missed: result.missedLetterIds.map((id) => {
      const letter = letterById(id);
      return { id, glyph: letter?.glyph ?? "", name: letter?.name ?? id };
    }),
    sessionBreak: result.sessionBreak,
    coins: result.student.coins,
    stars: result.student.stars,
    streak: result.student.streak,
    shields: result.student.streakShields,
    segmentIndex: result.student.level1Segment,
    levelPassed: result.student.level1Passed,
    companionStage: result.student.companionStage,
    nextTitle: next?.title ?? null,
  };
}

function canPlay(student: Student, segmentId: string) {
  if (student.level1Passed) return true;
  return SEGMENTS[student.level1Segment]?.id === segmentId;
}

async function persist(store: Store, result: ReturnType<typeof applyActivity>) {
  await store.saveStudent(result.student);
  if (result.stats.length) await store.saveLetterStats(result.student.id, result.stats);
  await store.insertEvent(result.event);
}

export async function completeTeach(
  store: Store,
  studentId: string,
  classId: string,
  segmentId: string,
  durationMs: number,
) {
  const student = await store.findStudentInClass(classId, studentId);
  if (!student) return { error: "Your session ended. Tap your name again." as const };
  const segment = segmentById(segmentId);
  if (!segment || segment.type !== "teach") return { error: "That activity is not available." as const };
  if (!canPlay(student, segmentId)) return { error: "Finish the earlier part first." as const };
  const stats = await store.getLetterStats(studentId);
  const result = applyActivity({
    student,
    stats,
    kind: "teach",
    segmentId,
    correctFlags: [],
    perLetter: [],
    durationMs,
  });
  await persist(store, result);
  return { view: viewFrom(result) };
}

export async function startRun(store: Store, studentId: string, classId: string, segmentId: string) {
  const student = await store.findStudentInClass(classId, studentId);
  if (!student) return { error: "Your session ended. Tap your name again." as const };
  const segment = segmentById(segmentId);
  if (!segment || segment.type === "teach") return { error: "That activity is not available." as const };
  if (!canPlay(student, segmentId)) return { error: "Finish the earlier part first." as const };
  const stats = await store.getLetterStats(studentId);
  const questions = buildQuestions(segment, stats);
  const run = {
    id: randomUUID(),
    studentId,
    segmentId,
    questions,
    status: "active" as const,
    createdAt: new Date().toISOString(),
  };
  await store.saveRun(run);
  return { runId: run.id, questions };
}

export async function finishRun(
  store: Store,
  studentId: string,
  classId: string,
  runId: string,
  answers: { questionId: string; choiceId: string }[],
  durationMs: number,
) {
  const student = await store.findStudentInClass(classId, studentId);
  if (!student) return { error: "Your session ended. Tap your name again." as const };
  const run = await store.getRun(runId, studentId);
  if (!run) return { error: "That round is already finished." as const };
  if (!canPlay(student, run.segmentId) && !student.level1Passed) {
    return { error: "Finish the earlier part first." as const };
  }
  const segment = segmentById(run.segmentId);
  if (!segment || segment.type === "teach") return { error: "That activity is not available." as const };
  const scored = scoreAnswers(run.questions, answers);
  const stats = await store.getLetterStats(studentId);
  const result = applyActivity({
    student,
    stats,
    kind: segment.type === "check" ? "check" : "practice",
    segmentId: run.segmentId,
    correctFlags: scored.flags,
    perLetter: scored.perLetter,
    durationMs,
  });
  await persist(store, result);
  await store.completeRun(run.id, studentId);
  return { view: viewFrom(result) };
}
