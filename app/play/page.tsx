import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/header";
import { Companion } from "@/components/portrait";
import { SwitchPlayer } from "@/components/switch-player";
import { WorldMap } from "@/components/world-map";
import { loadStudent } from "@/lib/auth";
import { SEGMENTS } from "@/lib/curriculum";

export const metadata = { title: "Your map" };

export default async function PlayPage() {
  const student = await loadStudent();
  if (!student) redirect("/join");
  const next = student.level1Passed ? null : SEGMENTS[student.level1Segment];
  return (
    <div className="sky">
      <SiteHeader studentName={student.displayName} />
      <main className="stage">
        <section className="hero-card">
          <p className="eyebrow">{student.displayName}</p>
          <h1>{student.level1Passed ? "Village Gate is clear" : next?.title ?? "Village Gate"}</h1>
          <p className="lede">
            {student.coins} coins · {student.stars} stars · {student.streak} day streak · {student.streakShields} shield
          </p>
          <Companion kind={student.companion} stage={student.companionStage} size={64} />
        </section>
        <WorldMap passed={student.level1Passed} playHref="/play/level/1" />
        <div className="start-dock">
          <Link href="/play/level/1" className="start-btn" data-testid="continue-level">
            {student.level1Passed ? "Practice letters" : "Continue"}
          </Link>
          <div><SwitchPlayer /></div>
        </div>
      </main>
    </div>
  );
}
