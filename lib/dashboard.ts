import { LANDS } from "./curriculum";
import { ago, daysBetween, todayInTz, weekOf } from "./format";
import type { LetterStat, StoredLetterStat, Student, TeacherBundle } from "./models";

export type RosterRow = {
  id: string;
  displayName: string;
  companion: Student["companion"];
  companionStage: Student["companionStage"];
  hair: Student["hair"];
  outfit: Student["outfit"];
  skin: Student["skin"];
  level: number;
  levelName: string;
  levelPa: string;
  stars: number;
  streak: number;
  lastPlayed: string;
  lastPlayedAt: string | null;
  missing: { id: string; glyph: string }[];
  needsHelp: boolean;
  weeklyStars: number;
  passed: boolean;
};

export type DashboardData = {
  teacherName: string;
  className: string;
  code: string;
  studentCount: number;
  averageLevel: string;
  playedToday: number;
  avgTime: string;
  weekLabel: string;
  daysLeft: number;
  weeklyStars: number;
  trophyGoal: number;
  roster: RosterRow[];
  tricky: { id: string; glyph: string; kids: number }[];
  topReaders: { id: string; displayName: string; stars: number }[];
  storage: "demo" | "postgres";
};

function trickyIds(stats: LetterStat[]): string[] {
  return stats
    .map((stat) => {
      const attempts = stat.correct + stat.incorrect;
      const accuracy = attempts === 0 ? 1 : stat.correct / attempts;
      return { id: stat.letterId, attempts, accuracy, incorrect: stat.incorrect };
    })
    .filter((stat) => stat.attempts >= 2 && stat.accuracy < 0.7)
    .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect)
    .slice(0, 3)
    .map((stat) => stat.id);
}

export function buildDashboard(
  bundle: TeacherBundle,
  now: Date,
  storage: "demo" | "postgres",
  glyphs: Record<string, string>,
): DashboardData {
  const today = todayInTz(bundle.teacher.tz || "UTC", now);
  const week = weekOf(now, bundle.teacher.tz || "UTC");
  const weekStart = Date.parse(week.startIso);
  const weekAgo = now.getTime() - 7 * 86400000;
  const statsByStudent = new Map<string, StoredLetterStat[]>();
  for (const stat of bundle.letterStats) {
    const list = statsByStudent.get(stat.studentId) ?? [];
    list.push(stat);
    statsByStudent.set(stat.studentId, list);
  }
  const weeklyByStudent = new Map<string, number>();
  const recentDurations: number[] = [];
  for (const event of bundle.events) {
    const when = Date.parse(event.createdAt);
    if (when >= weekStart) {
      weeklyByStudent.set(event.studentId, (weeklyByStudent.get(event.studentId) ?? 0) + event.stars);
    }
    if (when >= weekAgo) recentDurations.push(event.durationMs);
  }

  const roster: RosterRow[] = bundle.students.map((student) => {
    const missingIds = trickyIds(statsByStudent.get(student.id) ?? []);
    const inactive =
      Boolean(student.lastPlayedOn) && daysBetween(student.lastPlayedOn as string, today) >= 3;
    const failedCheck = student.level1BestPercent > 0 && !student.level1Passed;
    const level = student.level1Passed ? 2 : 1;
    const land = LANDS[level - 1];
    return {
      id: student.id,
      displayName: student.displayName,
      companion: student.companion,
      companionStage: student.companionStage,
      hair: student.hair,
      outfit: student.outfit,
      skin: student.skin,
      level,
      levelName: land.name,
      levelPa: land.namePa,
      stars: student.stars,
      streak: student.streak,
      lastPlayed: ago(student.lastPlayedAt, now),
      lastPlayedAt: student.lastPlayedAt,
      missing: missingIds.map((id) => ({ id, glyph: glyphs[id] ?? id })),
      needsHelp: missingIds.length > 0 || inactive || failedCheck,
      weeklyStars: weeklyByStudent.get(student.id) ?? 0,
      passed: student.level1Passed,
    };
  });

  const trickyMap = new Map<string, number>();
  for (const row of roster) {
    for (const letter of row.missing) {
      trickyMap.set(letter.id, (trickyMap.get(letter.id) ?? 0) + 1);
    }
  }
  const tricky = [...trickyMap.entries()]
    .map(([id, kids]) => ({ id, glyph: glyphs[id] ?? id, kids }))
    .sort((a, b) => b.kids - a.kids)
    .slice(0, 10);

  const playedToday = bundle.students.filter((student) => student.lastPlayedOn === today).length;
  const average =
    bundle.students.length === 0
      ? 0
      : bundle.students.reduce((sum, student) => sum + student.highestLevel, 0) / bundle.students.length;
  const rounded = Math.round(average * 10) / 10;
  const averageLevel = bundle.students.length === 0 ? "0" : Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  let avgTime = "0 min";
  if (recentDurations.length > 0) {
    const avgMs = recentDurations.reduce((sum, value) => sum + value, 0) / recentDurations.length;
    avgTime = avgMs < 60000 ? "< 1 min" : `${Math.round(avgMs / 60000)} min`;
  }
  const weeklyStars = roster.reduce((sum, row) => sum + row.weeklyStars, 0);
  const topReaders = [...roster]
    .sort((a, b) => b.weeklyStars - a.weeklyStars || b.stars - a.stars)
    .slice(0, 4)
    .map((row) => ({ id: row.id, displayName: row.displayName, stars: row.weeklyStars }));

  return {
    teacherName: bundle.teacher.displayName,
    className: bundle.klass.name,
    code: bundle.klass.code,
    studentCount: bundle.students.length,
    averageLevel,
    playedToday,
    avgTime,
    weekLabel: week.label,
    daysLeft: week.daysLeft,
    weeklyStars,
    trophyGoal: 200,
    roster,
    tricky,
    topReaders,
    storage,
  };
}
