import { redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
import { getTeacherContext } from "@/lib/auth";
import { LETTERS } from "@/lib/curriculum";
import { buildDashboard } from "@/lib/dashboard";
import { isDemoMode } from "@/lib/env";
import { withStore } from "@/lib/store";

export const metadata = { title: "Teacher dashboard" };

export default async function TeacherPage() {
  const teacher = await getTeacherContext();
  if (!teacher) redirect("/teacher/login");
  const bundle = await withStore((store) => store.loadTeacherBundle(teacher.teacherId));
  if (!bundle) redirect("/teacher/login");
  const glyphs = Object.fromEntries(LETTERS.map((letter) => [letter.id, letter.glyph]));
  const data = buildDashboard(bundle, new Date(), isDemoMode() ? "demo" : "postgres", glyphs);
  return <Dashboard data={data} />;
}
