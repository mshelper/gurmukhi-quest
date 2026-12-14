import { randomUUID } from "crypto";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type {
  ClassRoom,
  Device,
  LetterStat,
  LevelEvent,
  PublicStudent,
  Question,
  Session,
  Student,
  Teacher,
  TeacherBundle,
} from "../models";
import { StoreError } from "../models";
import type { CompanionId, HairId, OutfitId, SkinId } from "../names";
import { SCHEMA } from "./schema";
import type { Store } from "./memory";

type Sql = NeonQueryFunction<false, false>;

const globalForSql = globalThis as { gqSql?: Sql; gqReady?: Promise<void> };

function isUnique(error: unknown): boolean {
  if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "23505") {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("duplicate key") || message.includes("23505");
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
}

function isoOrNull(value: unknown): string | null {
  if (value == null) return null;
  return iso(value);
}

function num(value: unknown): number {
  return Number(value ?? 0);
}

function mapTeacher(row: Record<string, unknown>): Teacher {
  return {
    id: String(row.id),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    displayName: String(row.display_name),
    tz: String(row.tz),
    createdAt: iso(row.created_at),
  };
}

function mapClass(row: Record<string, unknown>): ClassRoom {
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    name: String(row.name),
    code: String(row.code),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapStudent(row: Record<string, unknown>): Student {
  return {
    id: String(row.id),
    classId: String(row.class_id),
    displayName: String(row.display_name),
    nameKey: String(row.name_key),
    companion: String(row.companion) as CompanionId,
    companionStage: String(row.companion_stage) as Student["companionStage"],
    hair: String(row.hair) as HairId,
    outfit: String(row.outfit) as OutfitId,
    skin: String(row.skin) as SkinId,
    coins: num(row.coins),
    stars: num(row.stars),
    streak: num(row.streak),
    streakShields: num(row.streak_shields),
    lastPlayedOn: row.last_played_on == null ? null : String(row.last_played_on),
    lastPlayedAt: isoOrNull(row.last_played_at),
    tz: String(row.tz),
    highestLevel: num(row.highest_level),
    level1Segment: num(row.level1_segment),
    level1Passed: Boolean(row.level1_passed),
    level1Stars: num(row.level1_stars),
    level1BestPercent: num(row.level1_best_percent),
    chestOpened: Boolean(row.chest_opened),
    createdAt: iso(row.created_at),
  };
}

function mapSession(row: Record<string, unknown>): Session {
  return {
    id: String(row.id),
    tokenHash: String(row.token_hash),
    kind: String(row.kind) as Session["kind"],
    teacherId: row.teacher_id == null ? null : String(row.teacher_id),
    studentId: row.student_id == null ? null : String(row.student_id),
    classId: row.class_id == null ? null : String(row.class_id),
    expiresAt: iso(row.expires_at),
    createdAt: iso(row.created_at),
  };
}

async function rows(sql: Sql, text: string, params: unknown[] = []): Promise<Record<string, unknown>[]> {
  const result = await sql.query(text, params);
  return result as Record<string, unknown>[];
}

export async function migrate(sql: Sql): Promise<void> {
  if (!globalForSql.gqReady || globalForSql.gqSql !== sql) {
    globalForSql.gqSql = sql;
    globalForSql.gqReady = (async () => {
      for (const statement of SCHEMA) await sql.query(statement);
    })().catch((error) => {
      globalForSql.gqReady = undefined;
      throw error;
    });
  }
  await globalForSql.gqReady;
}

export function createPostgresStore(sql: Sql): Store {
  return {
    mode: "postgres",
    async createTeacherAndClass(input) {
      try {
        await sql.transaction([
          sql.query(
            `INSERT INTO teachers (id, email, password_hash, display_name, tz, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              input.teacher.id,
              input.teacher.email,
              input.teacher.passwordHash,
              input.teacher.displayName,
              input.teacher.tz,
              input.teacher.createdAt,
            ],
          ),
          sql.query(
            `INSERT INTO classes (id, teacher_id, name, code, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              input.klass.id,
              input.klass.teacherId,
              input.klass.name,
              input.klass.code,
              input.klass.createdAt,
              input.klass.updatedAt,
            ],
          ),
        ]);
      } catch (error) {
        if (isUnique(error)) {
          const message = error instanceof Error ? error.message : "";
          if (message.includes("classes") || message.includes("code")) {
            throw new StoreError("code-taken", "Please try that again.");
          }
          throw new StoreError("email-taken", "An account with that email already exists. Try logging in.");
        }
        throw error;
      }
      return input;
    },
    async findTeacherByEmail(email) {
      const found = await rows(sql, `SELECT * FROM teachers WHERE email = $1`, [email]);
      return found[0] ? mapTeacher(found[0]) : null;
    },
    async findTeacherById(id) {
      const found = await rows(sql, `SELECT * FROM teachers WHERE id = $1`, [id]);
      return found[0] ? mapTeacher(found[0]) : null;
    },
    async createSession(session) {
      await sql.query(
        `INSERT INTO sessions (id, token_hash, kind, teacher_id, student_id, class_id, expires_at, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          session.id,
          session.tokenHash,
          session.kind,
          session.teacherId,
          session.studentId,
          session.classId,
          session.expiresAt,
          session.createdAt,
        ],
      );
    },
    async findSession(tokenHash) {
      const found = await rows(
        sql,
        `SELECT * FROM sessions WHERE token_hash = $1 AND expires_at > now()`,
        [tokenHash],
      );
      return found[0] ? mapSession(found[0]) : null;
    },
    async deleteSession(tokenHash) {
      await sql.query(`DELETE FROM sessions WHERE token_hash = $1`, [tokenHash]);
    },
    async findClassByCode(code) {
      const found = await rows(sql, `SELECT * FROM classes WHERE code = $1`, [code]);
      return found[0] ? mapClass(found[0]) : null;
    },
    async regenerateCode(teacherId, classId, code) {
      try {
        const found = await rows(
          sql,
          `UPDATE classes SET code = $1, updated_at = now()
           WHERE id = $2 AND teacher_id = $3
           RETURNING *`,
          [code, classId, teacherId],
        );
        return found[0] ? mapClass(found[0]) : null;
      } catch (error) {
        if (isUnique(error)) throw new StoreError("code-taken", "Please try that again.");
        throw error;
      }
    },
    async createDevice(device) {
      await sql.query(
        `INSERT INTO devices (id, class_id, token_hash, tz, created_at, last_seen_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [device.id, device.classId, device.tokenHash, device.tz, device.createdAt, device.lastSeenAt],
      );
    },
    async findDevice(tokenHash) {
      const found = await rows(
        sql,
        `SELECT d.*, c.name AS class_name
         FROM devices d
         JOIN classes c ON c.id = d.class_id
         WHERE d.token_hash = $1`,
        [tokenHash],
      );
      const row = found[0];
      if (!row) return null;
      const device: Device & { className: string } = {
        id: String(row.id),
        classId: String(row.class_id),
        tokenHash: String(row.token_hash),
        tz: String(row.tz),
        createdAt: iso(row.created_at),
        lastSeenAt: iso(row.last_seen_at),
        className: String(row.class_name),
      };
      return device;
    },
    async deleteDevice(tokenHash) {
      await sql.query(`DELETE FROM devices WHERE token_hash = $1`, [tokenHash]);
    },
    async listPublicStudents(classId) {
      const found = await rows(
        sql,
        `SELECT id, display_name, companion, companion_stage, hair, outfit, skin
         FROM students WHERE class_id = $1
         ORDER BY display_name, created_at`,
        [classId],
      );
      return found.map(
        (row): PublicStudent => ({
          id: String(row.id),
          displayName: String(row.display_name),
          companion: String(row.companion) as CompanionId,
          companionStage: String(row.companion_stage) as PublicStudent["companionStage"],
          hair: String(row.hair) as HairId,
          outfit: String(row.outfit) as OutfitId,
          skin: String(row.skin) as SkinId,
        }),
      );
    },
    async createStudent(student) {
      const countRows = await rows(sql, `SELECT count(*)::int AS n FROM students WHERE class_id = $1`, [
        student.classId,
      ]);
      if (num(countRows[0]?.n) >= 40) {
        throw new StoreError("full", "This class is full. Ask your teacher for help.");
      }
      try {
        await sql.query(
          `INSERT INTO students (
            id, class_id, display_name, name_key, companion, companion_stage, hair, outfit, skin,
            coins, stars, streak, streak_shields, last_played_on, last_played_at, tz, highest_level,
            level1_segment, level1_passed, level1_stars, level1_best_percent, chest_opened, created_at
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,
            $10,$11,$12,$13,$14,$15,$16,$17,
            $18,$19,$20,$21,$22,$23
          )`,
          studentParams(student),
        );
      } catch (error) {
        if (isUnique(error)) {
          throw new StoreError("name-taken", "That name is already in this class. Try a different nickname.");
        }
        throw error;
      }
      return student;
    },
    async findStudentInClass(classId, studentId) {
      const found = await rows(sql, `SELECT * FROM students WHERE id = $1 AND class_id = $2`, [studentId, classId]);
      return found[0] ? mapStudent(found[0]) : null;
    },
    async countStudents(classId) {
      const found = await rows(sql, `SELECT count(*)::int AS n FROM students WHERE class_id = $1`, [classId]);
      return num(found[0]?.n);
    },
    async saveStudent(student) {
      const found = await rows(
        sql,
        `UPDATE students SET
          display_name = $3,
          name_key = $4,
          companion = $5,
          companion_stage = $6,
          hair = $7,
          outfit = $8,
          skin = $9,
          coins = $10,
          stars = $11,
          streak = $12,
          streak_shields = $13,
          last_played_on = $14,
          last_played_at = $15,
          tz = $16,
          highest_level = $17,
          level1_segment = $18,
          level1_passed = $19,
          level1_stars = $20,
          level1_best_percent = $21,
          chest_opened = $22
        WHERE id = $1 AND class_id = $2
        RETURNING id`,
        [
          student.id,
          student.classId,
          student.displayName,
          student.nameKey,
          student.companion,
          student.companionStage,
          student.hair,
          student.outfit,
          student.skin,
          student.coins,
          student.stars,
          student.streak,
          student.streakShields,
          student.lastPlayedOn,
          student.lastPlayedAt,
          student.tz,
          student.highestLevel,
          student.level1Segment,
          student.level1Passed,
          student.level1Stars,
          student.level1BestPercent,
          student.chestOpened,
        ],
      );
      if (!found[0]) throw new StoreError("not-found", "That reader was not found.");
    },
    async getLetterStats(studentId) {
      const found = await rows(sql, `SELECT * FROM letter_stats WHERE student_id = $1`, [studentId]);
      return found.map(
        (row): LetterStat => ({
          letterId: String(row.letter_id),
          correct: num(row.correct),
          incorrect: num(row.incorrect),
          correctStreak: num(row.correct_streak),
          lastCorrect: row.last_correct == null ? null : Boolean(row.last_correct),
          updatedAt: iso(row.updated_at),
        }),
      );
    },
    async saveLetterStats(studentId, stats) {
      const queries = stats.map((stat) =>
        sql.query(
          `INSERT INTO letter_stats (student_id, letter_id, correct, incorrect, correct_streak, last_correct, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (student_id, letter_id) DO UPDATE SET
             correct = EXCLUDED.correct,
             incorrect = EXCLUDED.incorrect,
             correct_streak = EXCLUDED.correct_streak,
             last_correct = EXCLUDED.last_correct,
             updated_at = EXCLUDED.updated_at`,
          [studentId, stat.letterId, stat.correct, stat.incorrect, stat.correctStreak, stat.lastCorrect, stat.updatedAt],
        ),
      );
      if (queries.length) await sql.transaction(queries);
    },
    async insertEvent(event) {
      await sql.query(
        `INSERT INTO level_events (id, student_id, segment_id, correct, total, stars, coins, duration_ms, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          event.id,
          event.studentId,
          event.segmentId,
          event.correct,
          event.total,
          event.stars,
          event.coins,
          event.durationMs,
          event.createdAt,
        ],
      );
    },
    async saveRun(run) {
      await sql.transaction([
        sql.query(`DELETE FROM game_runs WHERE student_id = $1 AND segment_id = $2 AND status = 'active'`, [
          run.studentId,
          run.segmentId,
        ]),
        sql.query(
          `INSERT INTO game_runs (id, student_id, segment_id, questions_json, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [run.id, run.studentId, run.segmentId, JSON.stringify(run.questions), run.status, run.createdAt],
        ),
      ]);
    },
    async getRun(runId, studentId) {
      const found = await rows(
        sql,
        `SELECT * FROM game_runs WHERE id = $1 AND student_id = $2 AND status = 'active'`,
        [runId, studentId],
      );
      const row = found[0];
      if (!row) return null;
      const questions = JSON.parse(String(row.questions_json)) as Question[];
      return {
        id: String(row.id),
        studentId: String(row.student_id),
        segmentId: String(row.segment_id),
        questions,
        status: "active",
        createdAt: iso(row.created_at),
      };
    },
    async completeRun(runId, studentId) {
      await sql.query(`DELETE FROM game_runs WHERE id = $1 AND student_id = $2`, [runId, studentId]);
    },
    async loadTeacherBundle(teacherId) {
      const teacherRows = await rows(sql, `SELECT * FROM teachers WHERE id = $1`, [teacherId]);
      if (!teacherRows[0]) return null;
      const classRows = await rows(
        sql,
        `SELECT * FROM classes WHERE teacher_id = $1 ORDER BY created_at ASC LIMIT 1`,
        [teacherId],
      );
      if (!classRows[0]) return null;
      const klass = mapClass(classRows[0]);
      const studentRows = await rows(sql, `SELECT * FROM students WHERE class_id = $1 ORDER BY display_name`, [
        klass.id,
      ]);
      const students = studentRows.map(mapStudent);
      const statRows = await rows(
        sql,
        `SELECT ls.* FROM letter_stats ls
         JOIN students s ON s.id = ls.student_id
         JOIN classes c ON c.id = s.class_id
         WHERE c.teacher_id = $1 AND c.id = $2`,
        [teacherId, klass.id],
      );
      const eventRows = await rows(
        sql,
        `SELECT e.* FROM level_events e
         JOIN students s ON s.id = e.student_id
         JOIN classes c ON c.id = s.class_id
         WHERE c.teacher_id = $1 AND c.id = $2 AND e.created_at > now() - interval '21 days'`,
        [teacherId, klass.id],
      );
      return {
        teacher: mapTeacher(teacherRows[0]),
        klass,
        students,
        letterStats: statRows.map((row) => ({
          studentId: String(row.student_id),
          letterId: String(row.letter_id),
          correct: num(row.correct),
          incorrect: num(row.incorrect),
          correctStreak: num(row.correct_streak),
          lastCorrect: row.last_correct == null ? null : Boolean(row.last_correct),
          updatedAt: iso(row.updated_at),
        })),
        events: eventRows.map(
          (row): LevelEvent => ({
            id: String(row.id),
            studentId: String(row.student_id),
            segmentId: String(row.segment_id),
            correct: num(row.correct),
            total: num(row.total),
            stars: num(row.stars),
            coins: num(row.coins),
            durationMs: num(row.duration_ms),
            createdAt: iso(row.created_at),
          }),
        ),
      } satisfies TeacherBundle;
    },
    async deleteStudentForTeacher(teacherId, studentId) {
      const found = await rows(
        sql,
        `DELETE FROM students s USING classes c
         WHERE s.id = $1 AND s.class_id = c.id AND c.teacher_id = $2
         RETURNING s.id`,
        [studentId, teacherId],
      );
      return Boolean(found[0]);
    },
    async countRecent(bucket, keyHash, sinceMs) {
      const found = await rows(
        sql,
        `SELECT count(*)::int AS n FROM rate_limits
         WHERE bucket = $1 AND key_hash = $2 AND created_at >= $3`,
        [bucket, keyHash, new Date(sinceMs).toISOString()],
      );
      return num(found[0]?.n);
    },
    async addHit(bucket, keyHash) {
      await sql.query(`DELETE FROM rate_limits WHERE created_at < now() - interval '1 day'`);
      await sql.query(`INSERT INTO rate_limits (id, bucket, key_hash, created_at) VALUES ($1, $2, $3, now())`, [
        randomUUID(),
        bucket,
        keyHash,
      ]);
    },
  };
}

function studentParams(student: Student): unknown[] {
  return [
    student.id,
    student.classId,
    student.displayName,
    student.nameKey,
    student.companion,
    student.companionStage,
    student.hair,
    student.outfit,
    student.skin,
    student.coins,
    student.stars,
    student.streak,
    student.streakShields,
    student.lastPlayedOn,
    student.lastPlayedAt,
    student.tz,
    student.highestLevel,
    student.level1Segment,
    student.level1Passed,
    student.level1Stars,
    student.level1BestPercent,
    student.chestOpened,
    student.createdAt,
  ];
}

export function neonClient(url: string): Sql {
  return neon(url);
}
