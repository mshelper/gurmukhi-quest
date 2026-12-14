import type { CompanionId, HairId, OutfitId, SkinId } from "./names";

export type Question = {
  id: string;
  mode: "pop" | "catch" | "name";
  targetId: string;
  promptName: string;
  audio: string;
  choices: { id: string; glyph: string }[];
};

export type Teacher = {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  tz: string;
  createdAt: string;
};

export type ClassRoom = {
  id: string;
  teacherId: string;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
};

export type Device = {
  id: string;
  classId: string;
  tokenHash: string;
  tz: string;
  createdAt: string;
  lastSeenAt: string;
};

export type Student = {
  id: string;
  classId: string;
  displayName: string;
  nameKey: string;
  companion: CompanionId;
  companionStage: "egg" | "hatchling";
  hair: HairId;
  outfit: OutfitId;
  skin: SkinId;
  coins: number;
  stars: number;
  streak: number;
  streakShields: number;
  lastPlayedOn: string | null;
  lastPlayedAt: string | null;
  tz: string;
  highestLevel: number;
  level1Segment: number;
  level1Passed: boolean;
  level1Stars: number;
  level1BestPercent: number;
  chestOpened: boolean;
  createdAt: string;
};

export type PublicStudent = {
  id: string;
  displayName: string;
  companion: CompanionId;
  companionStage: "egg" | "hatchling";
  hair: HairId;
  outfit: OutfitId;
  skin: SkinId;
};

export type Session = {
  id: string;
  tokenHash: string;
  kind: "teacher" | "student";
  teacherId: string | null;
  studentId: string | null;
  classId: string | null;
  expiresAt: string;
  createdAt: string;
};

export type LetterStat = {
  letterId: string;
  correct: number;
  incorrect: number;
  correctStreak: number;
  lastCorrect: boolean | null;
  updatedAt: string;
};

export type StoredLetterStat = LetterStat & { studentId: string };

export type LevelEvent = {
  id: string;
  studentId: string;
  segmentId: string;
  correct: number;
  total: number;
  stars: number;
  coins: number;
  durationMs: number;
  createdAt: string;
};

export type GameRun = {
  id: string;
  studentId: string;
  segmentId: string;
  questions: Question[];
  status: "active" | "done";
  createdAt: string;
};

export type DemoDB = {
  teachers: Teacher[];
  classes: ClassRoom[];
  students: Student[];
  devices: Device[];
  sessions: Session[];
  letterStats: StoredLetterStat[];
  levelEvents: LevelEvent[];
  gameRuns: GameRun[];
  rateLimits: { bucket: string; keyHash: string; createdAt: number }[];
};

export function emptyDb(): DemoDB {
  return {
    teachers: [],
    classes: [],
    students: [],
    devices: [],
    sessions: [],
    letterStats: [],
    levelEvents: [],
    gameRuns: [],
    rateLimits: [],
  };
}

export function toPublicStudent(student: Student): PublicStudent {
  return {
    id: student.id,
    displayName: student.displayName,
    companion: student.companion,
    companionStage: student.companionStage,
    hair: student.hair,
    outfit: student.outfit,
    skin: student.skin,
  };
}

export type TeacherBundle = {
  teacher: Teacher;
  klass: ClassRoom;
  students: Student[];
  letterStats: StoredLetterStat[];
  events: LevelEvent[];
};

export class StoreError extends Error {
  code: "email-taken" | "name-taken" | "full" | "not-found" | "code-taken";

  constructor(code: StoreError["code"], message: string) {
    super(message);
    this.code = code;
  }
}
