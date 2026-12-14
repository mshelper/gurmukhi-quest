import Link from "next/link";
import { Companion } from "@/components/portrait";
import { SiteHeader } from "@/components/header";
import { WorldMap } from "@/components/world-map";
import { SEGMENTS } from "@/lib/curriculum";
import { getHomeContext } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";

export default async function HomePage() {
  const { student } = await getHomeContext();
  const href = student ? "/play" : "/join";
  const next = student && !student.level1Passed ? SEGMENTS[student.level1Segment] : null;
  return (
    <div className="sky">
      <SiteHeader studentName={student?.displayName} />
      <main className="stage">
        <section className="hero-card">
          <p className="eyebrow">Ten lands</p>
          <h1>Your reading adventure</h1>
          <p className="pa hero-pa" lang="pa">ਸ਼ੁਰੂ ਕਰੀਏ</p>
          <p className="lede">Travel through 10 magical lands and learn to read Gurmukhi.</p>
        </section>
        <WorldMap passed={Boolean(student?.level1Passed)} playHref={href} />
        <aside className="float-card left">
          <Companion kind={student?.companion ?? "sunny"} stage={student?.companionStage ?? "egg"} size={72} />
          <h2>Meet your companion</h2>
          <p className="fine">Pick an egg when you join. It hatches when you finish Village Gate, then grows as you read.</p>
        </aside>
        <aside className="float-card right">
          <p className="eyebrow">Today</p>
          <h2>{next ? next.title : "First sound"}</h2>
          <p className="glyph" lang="pa">ਅ</p>
          <p className="fine">{student ? `${student.coins} coins saved on this reader.` : "Play Village Gate to earn coins."}</p>
        </aside>
        <div className="start-dock">
          <Link href={href} className="start-btn" data-testid="start-button">
            {student ? "Continue" : "Start"} <span className="pa" lang="pa">ਸ਼ੁਰੂ</span>
          </Link>
          <p className="fine">
            Free for your class. No email needed.
            {isDemoMode() ? " Preview code: TEST." : ""}
          </p>
        </div>
      </main>
    </div>
  );
}
