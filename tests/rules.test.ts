import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LETTERS, SEGMENTS } from "../lib/curriculum";
import { buildDashboard } from "../lib/dashboard";
import { decodeDemo, encodeDemo } from "../lib/demo-codec";
import { daysBetween, todayInTz } from "../lib/format";
import { emptyDb, type LetterStat, type Student, type TeacherBundle } from "../lib/models";
import { normalizeDisplayName } from "../lib/names";
import { applyActivity } from "../lib/progress";
import { buildQuestions } from "../lib/questions";
import { passesCheck, starsForPercent } from "../lib/score";
import { nextStreak } from "../lib/streak";
import { ensureDemoClass } from "../lib/demo-class";
import { createMemoryStore } from "../lib/store/memory";

function student(over: Partial<Student> = {}): Student {
  return {
    id: "s1",
    classId: "c1",
    displayName: "Simran",
    nameKey: "simran",
    companion: "sunny",
    companionStage: "egg",
    hair: "patka",
    outfit: "ember",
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
    createdAt: "2026-12-14T00:00:00.000Z",
    ...over,
  };
}

describe("streak and scoring", () => {
  it("counts calendar days and shield use", () => {
    assert.equal(daysBetween("2026-12-13", "2026-12-14"), 1);
    assert.equal(daysBetween("2026-12-12", "2026-12-14"), 2);
    assert.equal(nextStreak({ lastPlayedOn: null, today: "2026-12-14", streak: 0, shields: 1 }).streak, 1);
    assert.equal(nextStreak({ lastPlayedOn: "2026-12-14", today: "2026-12-14", streak: 2, shields: 1 }).streak, 2);
    assert.equal(nextStreak({ lastPlayedOn: "2026-12-13", today: "2026-12-14", streak: 2, shields: 1 }).streak, 3);
    const saved = nextStreak({ lastPlayedOn: "2026-12-12", today: "2026-12-14", streak: 4, shields: 1 });
    assert.equal(saved.streak, 5);
    assert.equal(saved.shields, 0);
    assert.equal(saved.shieldUsed, true);
    const reset = nextStreak({ lastPlayedOn: "2026-12-12", today: "2026-12-14", streak: 4, shields: 0 });
    assert.equal(reset.streak, 1);
    assert.equal(reset.shieldUsed, false);
    assert.equal(todayInTz("UTC", new Date("2026-12-14T15:00:00Z")), "2026-12-14");
  });

  it("passes at 80 percent and awards stars in bands", () => {
    assert.equal(passesCheck(8, 10), true);
    assert.equal(passesCheck(7, 10), false);
    assert.equal(starsForPercent(80), 1);
    assert.equal(starsForPercent(90), 2);
    assert.equal(starsForPercent(100), 3);
    assert.equal(starsForPercent(79), 0);
  });

  it("advances lessons, then hatches once on a passing check", () => {
    const taught = applyActivity({
      student: student(),
      stats: [],
      kind: "teach",
      segmentId: "teach-1",
      correctFlags: [],
      perLetter: [],
      now: new Date("2026-12-14T12:00:00Z"),
    });
    assert.equal(taught.student.level1Segment, 1);
    assert.equal(taught.coinsAwarded, 5);

    const skipped = applyActivity({
      student: student(),
      stats: [],
      kind: "practice",
      segmentId: "pop-1",
      correctFlags: [true, true, true],
      perLetter: [],
      now: new Date("2026-12-14T12:00:00Z"),
    });
    assert.equal(skipped.student.level1Segment, 0);
    assert.equal(skipped.coinsAwarded, 0);

    const checkIndex = SEGMENTS.findIndex((segment) => segment.id === "check");
    const flags = Array.from({ length: 10 }, (_, index) => index < 7);
    const failed = applyActivity({
      student: student({ level1Segment: checkIndex }),
      stats: [],
      kind: "check",
      segmentId: "check",
      correctFlags: flags,
      perLetter: flags.map((correct, index) => ({ letterId: LETTERS[index].id, correct })),
      now: new Date("2026-12-14T12:00:00Z"),
      rng: () => 0,
    });
    assert.equal(failed.passed, false);
    assert.equal(failed.coinsAwarded, 8);
    assert.equal(failed.student.companionStage, "egg");
    assert.equal(failed.student.level1Passed, false);

    const again = applyActivity({
      student: failed.student,
      stats: failed.stats,
      kind: "check",
      segmentId: "check",
      correctFlags: flags,
      perLetter: [],
      now: new Date("2026-12-14T13:00:00Z"),
    });
    assert.equal(again.coinsAwarded, 0);

    const passFlags = Array.from({ length: 10 }, (_, index) => index < 8);
    const passed = applyActivity({
      student: again.student,
      stats: again.stats,
      kind: "check",
      segmentId: "check",
      correctFlags: passFlags,
      perLetter: passFlags.map((correct, index) => ({ letterId: LETTERS[index].id, correct })),
      now: new Date("2026-12-14T14:00:00Z"),
      rng: () => 0.5,
    });
    assert.equal(passed.passed, true);
    assert.equal(passed.student.level1Passed, true);
    assert.equal(passed.student.highestLevel, 2);
    assert.equal(passed.student.companionStage, "hatchling");
    assert.equal(passed.hatched, true);
    assert.equal(passed.student.chestOpened, true);
    assert.equal(passed.starsAwarded, 1);
    assert.ok(passed.chestCoins >= 20 && passed.chestCoins <= 50);

    const review = applyActivity({
      student: passed.student,
      stats: passed.stats,
      kind: "check",
      segmentId: "check",
      correctFlags: Array.from({ length: 10 }, () => true),
      perLetter: [],
      now: new Date("2026-12-14T15:00:00Z"),
    });
    assert.equal(review.hatched, false);
    assert.equal(review.chestCoins, 0);
    assert.equal(review.coinsAwarded, 0);
    assert.equal(review.starsAwarded, 2);
  });
});

describe("questions", () => {
  it("only uses letters the segment has taught", () => {
    const segment = SEGMENTS.find((item) => item.id === "pop-1");
    assert.ok(segment && segment.type === "pop");
    if (!segment || segment.type !== "pop") return;
    const allowed = new Set([...segment.pool, ...segment.distractorPool]);
    for (let i = 0; i < 20; i += 1) {
      const questions = buildQuestions(segment, [], Math.random);
      assert.equal(questions.length, segment.rounds);
      for (const question of questions) {
        assert.ok(allowed.has(question.targetId));
        assert.equal(new Set(question.choices.map((choice) => choice.id)).size, question.choices.length);
        assert.ok(question.choices.some((choice) => choice.id === question.targetId));
        for (const choice of question.choices) assert.ok(allowed.has(choice.id));
      }
    }
  });
});

describe("names and demo cookie", () => {
  it("accepts a nickname and rejects a one letter name", () => {
    assert.equal(normalizeDisplayName("  Simran  ")?.display, "Simran");
    assert.equal(normalizeDisplayName("ਸਿਮਰਨ")?.key, "ਸਿਮਰਨ");
    assert.equal(normalizeDisplayName("A"), null);
    assert.equal(normalizeDisplayName("nope!"), null);
  });

  it("round trips a signed demo blob and rejects tampering", () => {
    const db = emptyDb();
    db.teachers.push({
      id: "t1",
      email: "teacher@example.com",
      passwordHash: "hash",
      displayName: "Jas",
      tz: "UTC",
      createdAt: "2026-12-14T00:00:00.000Z",
    });
    const encoded = encodeDemo(db);
    assert.equal(decodeDemo(encoded).teachers[0].email, "teacher@example.com");
    assert.throws(() => decodeDemo(`${encoded.slice(0, -3)}aaa`));
  });
});

describe("ownership", () => {
  it("keeps teachers and classes apart and hides progress on the name list", async () => {
    const db = emptyDb();
    const store = createMemoryStore(db, () => {});
    const now = "2026-12-14T00:00:00.000Z";
    await store.createTeacherAndClass({
      teacher: { id: "t1", email: "a@example.com", passwordHash: "x", displayName: "A", tz: "UTC", createdAt: now },
      klass: { id: "c1", teacherId: "t1", name: "Sunday", code: "AMBK", createdAt: now, updatedAt: now },
    });
    await store.createTeacherAndClass({
      teacher: { id: "t2", email: "b@example.com", passwordHash: "x", displayName: "B", tz: "UTC", createdAt: now },
      klass: { id: "c2", teacherId: "t2", name: "Monday", code: "BRNK", createdAt: now, updatedAt: now },
    });
    const kid = student({ coins: 40, stars: 3 });
    await store.createStudent(kid);
    const visible = await store.listPublicStudents("c1");
    assert.equal(visible.length, 1);
    assert.equal("coins" in visible[0], false);
    assert.equal("stars" in visible[0], false);
    assert.equal(await store.findStudentInClass("c2", kid.id), null);
    assert.equal(await store.deleteStudentForTeacher("t2", kid.id), false);
    assert.ok(await store.findStudentInClass("c1", kid.id));
    await assert.rejects(
      () => store.createStudent(student({ id: "s2", displayName: "Simran", nameKey: "simran" })),
      /already in this class/,
    );
    assert.equal(await store.deleteStudentForTeacher("t1", kid.id), true);
    assert.equal(await store.findStudentInClass("c1", kid.id), null);
  });

  it("rate limits inside the store", async () => {
    const store = createMemoryStore(emptyDb(), () => {});
    assert.equal(await store.countRecent("code-ip", "k", 0), 0);
    await store.addHit("code-ip", "k", 1_000);
    await store.addHit("code-ip", "k", 1_000);
    assert.equal(await store.countRecent("code-ip", "k", 0), 2);
    assert.equal(await store.countRecent("code-ip", "other", 0), 0);
  });
});

describe("demo class TEST", () => {
  it("seeds sample readers in demo mode and stays off for a database store", async () => {
    const db = emptyDb();
    const store = createMemoryStore(db, () => {});
    const first = await ensureDemoClass(store);
    const second = await ensureDemoClass(store);
    assert.equal(first?.code, "TEST");
    assert.equal(second?.id, first?.id);
    const names = (await store.listPublicStudents(first!.id)).map((student) => student.displayName).sort();
    assert.deepEqual(names, ["Arjun", "Meher", "Noor", "Simran"]);
    assert.equal(db.students.length, 4);

    const postgres = createMemoryStore(emptyDb(), () => {}, "postgres");
    assert.equal(await ensureDemoClass(postgres), null);
  });
});

describe("dashboard", () => {
  it("lists letters a reader keeps missing", () => {
    const stats: LetterStat[] = [
      { letterId: "kakka", correct: 1, incorrect: 4, correctStreak: 0, lastCorrect: false, updatedAt: "2026-12-14T00:00:00.000Z" },
      { letterId: "aira", correct: 5, incorrect: 0, correctStreak: 5, lastCorrect: true, updatedAt: "2026-12-14T00:00:00.000Z" },
    ];
    const bundle: TeacherBundle = {
      teacher: { id: "t1", email: "a@example.com", passwordHash: "x", displayName: "Jas", tz: "UTC", createdAt: "2026-12-14T00:00:00.000Z" },
      klass: { id: "c1", teacherId: "t1", name: "Sunday class", code: "AMBK", createdAt: "2026-12-14T00:00:00.000Z", updatedAt: "2026-12-14T00:00:00.000Z" },
      students: [student({ lastPlayedOn: "2026-12-14", lastPlayedAt: "2026-12-14T12:00:00.000Z", stars: 2 })],
      letterStats: stats.map((stat) => ({ ...stat, studentId: "s1" })),
      events: [],
    };
    const data = buildDashboard(bundle, new Date("2026-12-14T18:00:00Z"), "demo", { kakka: "ਕ", aira: "ਅ" });
    assert.equal(data.roster[0].missing[0].glyph, "ਕ");
    assert.equal(data.tricky[0].kids, 1);
    assert.equal(data.playedToday, 1);
    assert.equal(data.code, "AMBK");
  });
});
