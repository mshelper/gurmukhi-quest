import type {
  ClassRoom,
  DemoDB,
  Device,
  GameRun,
  LetterStat,
  LevelEvent,
  PublicStudent,
  Session,
  Student,
  Teacher,
  TeacherBundle,
} from "../models";
import { StoreError, toPublicStudent } from "../models";

export type Store = {
  mode: "demo" | "postgres";
  createTeacherAndClass(input: {
    teacher: Teacher;
    klass: ClassRoom;
  }): Promise<{ teacher: Teacher; klass: ClassRoom }>;
  findTeacherByEmail(email: string): Promise<Teacher | null>;
  findTeacherById(id: string): Promise<Teacher | null>;
  createSession(session: Session): Promise<void>;
  findSession(tokenHash: string): Promise<Session | null>;
  deleteSession(tokenHash: string): Promise<void>;
  findClassByCode(code: string): Promise<ClassRoom | null>;
  regenerateCode(teacherId: string, classId: string, code: string): Promise<ClassRoom | null>;
  createDevice(device: Device): Promise<void>;
  findDevice(tokenHash: string): Promise<(Device & { className: string }) | null>;
  deleteDevice(tokenHash: string): Promise<void>;
  listPublicStudents(classId: string): Promise<PublicStudent[]>;
  createStudent(student: Student): Promise<Student>;
  findStudentInClass(classId: string, studentId: string): Promise<Student | null>;
  countStudents(classId: string): Promise<number>;
  saveStudent(student: Student): Promise<void>;
  getLetterStats(studentId: string): Promise<LetterStat[]>;
  saveLetterStats(studentId: string, stats: LetterStat[]): Promise<void>;
  insertEvent(event: LevelEvent): Promise<void>;
  saveRun(run: GameRun): Promise<void>;
  getRun(runId: string, studentId: string): Promise<GameRun | null>;
  completeRun(runId: string, studentId: string): Promise<void>;
  loadTeacherBundle(teacherId: string): Promise<TeacherBundle | null>;
  deleteStudentForTeacher(teacherId: string, studentId: string): Promise<boolean>;
  countRecent(bucket: string, keyHash: string, sinceMs: number): Promise<number>;
  addHit(bucket: string, keyHash: string, nowMs?: number): Promise<void>;
};

export function createMemoryStore(db: DemoDB, markDirty: () => void, mode: Store["mode"] = "demo"): Store {
  const mark = () => markDirty();

  return {
    mode,
    async createTeacherAndClass(input) {
      if (db.teachers.some((teacher) => teacher.email === input.teacher.email)) {
        throw new StoreError("email-taken", "An account with that email already exists. Try logging in.");
      }
      if (db.classes.some((klass) => klass.code === input.klass.code)) {
        throw new StoreError("code-taken", "Please try that again.");
      }
      db.teachers.push(input.teacher);
      db.classes.push(input.klass);
      mark();
      return input;
    },
    async findTeacherByEmail(email) {
      return db.teachers.find((teacher) => teacher.email === email) ?? null;
    },
    async findTeacherById(id) {
      return db.teachers.find((teacher) => teacher.id === id) ?? null;
    },
    async createSession(session) {
      const owned = db.sessions.filter(
        (item) =>
          (session.teacherId && item.teacherId === session.teacherId) ||
          (session.studentId && item.studentId === session.studentId),
      );
      if (owned.length >= 8) {
        owned.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const drop = new Set(owned.slice(0, owned.length - 7).map((item) => item.id));
        db.sessions = db.sessions.filter((item) => !drop.has(item.id));
      }
      db.sessions.push(session);
      mark();
    },
    async findSession(tokenHash) {
      const session = db.sessions.find((item) => item.tokenHash === tokenHash);
      if (!session) return null;
      if (Date.parse(session.expiresAt) <= Date.now()) return null;
      return session;
    },
    async deleteSession(tokenHash) {
      const before = db.sessions.length;
      db.sessions = db.sessions.filter((item) => item.tokenHash !== tokenHash);
      if (db.sessions.length !== before) mark();
    },
    async findClassByCode(code) {
      return db.classes.find((klass) => klass.code === code) ?? null;
    },
    async regenerateCode(teacherId, classId, code) {
      const klass = db.classes.find((item) => item.id === classId && item.teacherId === teacherId);
      if (!klass) return null;
      if (db.classes.some((item) => item.code === code && item.id !== classId)) {
        throw new StoreError("code-taken", "Please try that again.");
      }
      klass.code = code;
      klass.updatedAt = new Date().toISOString();
      mark();
      return { ...klass };
    },
    async createDevice(device) {
      db.devices.push(device);
      mark();
    },
    async findDevice(tokenHash) {
      const device = db.devices.find((item) => item.tokenHash === tokenHash);
      if (!device) return null;
      const klass = db.classes.find((item) => item.id === device.classId);
      if (!klass) return null;
      return { ...device, className: klass.name };
    },
    async deleteDevice(tokenHash) {
      const before = db.devices.length;
      db.devices = db.devices.filter((item) => item.tokenHash !== tokenHash);
      if (db.devices.length !== before) mark();
    },
    async listPublicStudents(classId) {
      return db.students
        .filter((student) => student.classId === classId)
        .sort((a, b) => a.displayName.localeCompare(b.displayName) || a.createdAt.localeCompare(b.createdAt))
        .map(toPublicStudent);
    },
    async createStudent(student) {
      const count = db.students.filter((item) => item.classId === student.classId).length;
      if (count >= 40) throw new StoreError("full", "This class is full. Ask your teacher for help.");
      if (db.students.some((item) => item.classId === student.classId && item.nameKey === student.nameKey)) {
        throw new StoreError("name-taken", "That name is already in this class. Try a different nickname.");
      }
      db.students.push(student);
      mark();
      return student;
    },
    async findStudentInClass(classId, studentId) {
      return db.students.find((student) => student.id === studentId && student.classId === classId) ?? null;
    },
    async countStudents(classId) {
      return db.students.filter((student) => student.classId === classId).length;
    },
    async saveStudent(student) {
      const index = db.students.findIndex((item) => item.id === student.id && item.classId === student.classId);
      if (index < 0) throw new StoreError("not-found", "That reader was not found.");
      db.students[index] = student;
      mark();
    },
    async getLetterStats(studentId) {
      return db.letterStats
        .filter((stat) => stat.studentId === studentId)
        .map((stat) => ({
          letterId: stat.letterId,
          correct: stat.correct,
          incorrect: stat.incorrect,
          correctStreak: stat.correctStreak,
          lastCorrect: stat.lastCorrect,
          updatedAt: stat.updatedAt,
        }));
    },
    async saveLetterStats(studentId, stats) {
      db.letterStats = db.letterStats.filter((stat) => stat.studentId !== studentId);
      for (const stat of stats) db.letterStats.push({ ...stat, studentId });
      mark();
    },
    async insertEvent(event) {
      db.levelEvents.push(event);
      mark();
    },
    async saveRun(run) {
      db.gameRuns = db.gameRuns.filter(
        (item) => !(item.studentId === run.studentId && item.segmentId === run.segmentId && item.status === "active"),
      );
      db.gameRuns.push(run);
      mark();
    },
    async getRun(runId, studentId) {
      return db.gameRuns.find((run) => run.id === runId && run.studentId === studentId && run.status === "active") ?? null;
    },
    async completeRun(runId, studentId) {
      const before = db.gameRuns.length;
      db.gameRuns = db.gameRuns.filter((run) => !(run.id === runId && run.studentId === studentId));
      if (db.gameRuns.length !== before) mark();
    },
    async loadTeacherBundle(teacherId) {
      const teacher = db.teachers.find((item) => item.id === teacherId);
      if (!teacher) return null;
      const klass = db.classes.find((item) => item.teacherId === teacherId);
      if (!klass) return null;
      const students = db.students.filter((student) => student.classId === klass.id);
      const ids = new Set(students.map((student) => student.id));
      return {
        teacher,
        klass,
        students,
        letterStats: db.letterStats.filter((stat) => ids.has(stat.studentId)),
        events: db.levelEvents.filter((event) => ids.has(event.studentId)),
      };
    },
    async deleteStudentForTeacher(teacherId, studentId) {
      const student = db.students.find((item) => item.id === studentId);
      if (!student) return false;
      const klass = db.classes.find((item) => item.id === student.classId);
      if (!klass || klass.teacherId !== teacherId) return false;
      db.students = db.students.filter((item) => item.id !== studentId);
      db.letterStats = db.letterStats.filter((stat) => stat.studentId !== studentId);
      db.levelEvents = db.levelEvents.filter((event) => event.studentId !== studentId);
      db.gameRuns = db.gameRuns.filter((run) => run.studentId !== studentId);
      db.sessions = db.sessions.filter((session) => session.studentId !== studentId);
      mark();
      return true;
    },
    async countRecent(bucket, keyHash, sinceMs) {
      return db.rateLimits.filter((hit) => hit.bucket === bucket && hit.keyHash === keyHash && hit.createdAt >= sinceMs)
        .length;
    },
    async addHit(bucket, keyHash, nowMs = Date.now()) {
      db.rateLimits = db.rateLimits.filter((hit) => nowMs - hit.createdAt < 86400000);
      db.rateLimits.push({ bucket, keyHash, createdAt: nowMs });
      mark();
    },
  };
}
