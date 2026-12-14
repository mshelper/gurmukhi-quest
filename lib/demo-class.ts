import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { todayInTz } from "./format";
import type { ClassRoom, LetterStat, LevelEvent, Student } from "./models";
import type { Store } from "./store/memory";

export const DEMO_CLASS_CODE = "TEST";
export const DEMO_TEACHER_ID = "demo-teacher";
export const DEMO_CLASS_ID = "demo-class";
const DEMO_EMAIL = "demo@quest.local";

function dayShift(day: string, delta: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function kid(input: Student): Student {
  return input;
}

export async function ensureDemoClass(store: Store): Promise<ClassRoom | null> {
  if (store.mode !== "demo") return null;
  const existing = await store.findClassByCode(DEMO_CLASS_CODE);
  if (existing) return existing;

  const now = new Date();
  const nowIso = now.toISOString();
  const today = todayInTz("UTC", now);
  const yesterday = dayShift(today, -1);

  await store.createTeacherAndClass({
    teacher: {
      id: DEMO_TEACHER_ID,
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash(randomUUID(), 4),
      displayName: "Demo teacher",
      tz: "UTC",
      createdAt: nowIso,
    },
    klass: {
      id: DEMO_CLASS_ID,
      teacherId: DEMO_TEACHER_ID,
      name: "Preview class",
      code: DEMO_CLASS_CODE,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  });

  const students: Student[] = [
    kid({
      id: "demo-simran",
      classId: DEMO_CLASS_ID,
      displayName: "Simran",
      nameKey: "simran",
      companion: "sunny",
      companionStage: "egg",
      hair: "braids",
      outfit: "river",
      skin: "golden",
      coins: 36,
      stars: 0,
      streak: 4,
      streakShields: 1,
      lastPlayedOn: today,
      lastPlayedAt: nowIso,
      tz: "UTC",
      highestLevel: 1,
      level1Segment: 4,
      level1Passed: false,
      level1Stars: 0,
      level1BestPercent: 0,
      chestOpened: false,
      createdAt: nowIso,
    }),
    kid({
      id: "demo-arjun",
      classId: DEMO_CLASS_ID,
      displayName: "Arjun",
      nameKey: "arjun",
      companion: "sky",
      companionStage: "egg",
      hair: "turban",
      outfit: "ember",
      skin: "deep",
      coins: 18,
      stars: 0,
      streak: 2,
      streakShields: 1,
      lastPlayedOn: today,
      lastPlayedAt: nowIso,
      tz: "UTC",
      highestLevel: 1,
      level1Segment: 2,
      level1Passed: false,
      level1Stars: 0,
      level1BestPercent: 0,
      chestOpened: false,
      createdAt: nowIso,
    }),
    kid({
      id: "demo-meher",
      classId: DEMO_CLASS_ID,
      displayName: "Meher",
      nameKey: "meher",
      companion: "berry",
      companionStage: "hatchling",
      hair: "bun",
      outfit: "plum",
      skin: "sand",
      coins: 84,
      stars: 2,
      streak: 6,
      streakShields: 1,
      lastPlayedOn: yesterday,
      lastPlayedAt: nowIso,
      tz: "UTC",
      highestLevel: 2,
      level1Segment: 9,
      level1Passed: true,
      level1Stars: 2,
      level1BestPercent: 90,
      chestOpened: true,
      createdAt: nowIso,
    }),
    kid({
      id: "demo-noor",
      classId: DEMO_CLASS_ID,
      displayName: "Noor",
      nameKey: "noor",
      companion: "sunny",
      companionStage: "egg",
      hair: "short",
      outfit: "leaf",
      skin: "golden",
      coins: 0,
      stars: 0,
      streak: 0,
      streakShields: 1,
      lastPlayedOn: null,
      lastPlayedAt: null,
      tz: "UTC",
      highestLevel: 1,
      level1Segment: 0,
      level1Passed: false,
      level1Stars: 0,
      level1BestPercent: 0,
      chestOpened: false,
      createdAt: nowIso,
    }),
  ];

  for (const student of students) await store.createStudent(student);

  const stats: Record<string, LetterStat[]> = {
    "demo-simran": [
      { letterId: "eeri", correct: 1, incorrect: 3, correctStreak: 0, lastCorrect: false, updatedAt: nowIso },
      { letterId: "aira", correct: 4, incorrect: 1, correctStreak: 2, lastCorrect: true, updatedAt: nowIso },
      { letterId: "oora", correct: 3, incorrect: 0, correctStreak: 3, lastCorrect: true, updatedAt: nowIso },
    ],
    "demo-arjun": [
      { letterId: "kakka", correct: 0, incorrect: 2, correctStreak: 0, lastCorrect: false, updatedAt: nowIso },
      { letterId: "oora", correct: 2, incorrect: 0, correctStreak: 2, lastCorrect: true, updatedAt: nowIso },
    ],
    "demo-meher": [
      { letterId: "sussa", correct: 6, incorrect: 0, correctStreak: 4, lastCorrect: true, updatedAt: nowIso },
      { letterId: "haha", correct: 5, incorrect: 1, correctStreak: 2, lastCorrect: true, updatedAt: nowIso },
    ],
  };
  for (const [studentId, rows] of Object.entries(stats)) {
    await store.saveLetterStats(studentId, rows);
  }

  const events: LevelEvent[] = [
    {
      id: "demo-event-meher",
      studentId: "demo-meher",
      segmentId: "check",
      correct: 9,
      total: 10,
      stars: 2,
      coins: 40,
      durationMs: 180000,
      createdAt: nowIso,
    },
    {
      id: "demo-event-simran",
      studentId: "demo-simran",
      segmentId: "pop-1",
      correct: 4,
      total: 6,
      stars: 0,
      coins: 16,
      durationMs: 120000,
      createdAt: nowIso,
    },
  ];
  for (const event of events) await store.insertEvent(event);

  const created = await store.findClassByCode(DEMO_CLASS_CODE);
  return created;
}
