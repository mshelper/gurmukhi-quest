import { redirect } from "next/navigation";
import { LevelPlay } from "@/components/level-play";
import { loadStudent } from "@/lib/auth";

export const metadata = { title: "Village Gate" };

export default async function LevelOnePage() {
  const student = await loadStudent();
  if (!student) redirect("/join");
  return (
    <div className="sky level-page">
      <LevelPlay student={student} />
    </div>
  );
}
