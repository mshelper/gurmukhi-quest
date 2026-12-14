"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SEGMENTS, letterById, segmentById } from "@/lib/curriculum";
import type { Question, Student } from "@/lib/models";
import { Celebration, LetterCatch, LetterCheck, SoundPop, TeachDeck, type Answer } from "./activities";
import { postJson } from "./client-api";
import type { ProgressView } from "@/lib/game-service";
import { SoundButton, sfx, unlockAudio } from "./sound";

type Phase = "brief" | "teach" | "game" | "break" | "fail" | "celebrate" | "cleared";

export function LevelPlay({ student: initial }: { student: Student }) {
  const [student, setStudent] = useState(initial);
  const [phase, setPhase] = useState<Phase>(initial.level1Passed ? "cleared" : "brief");
  const [segmentId, setSegmentId] = useState(SEGMENTS[Math.min(initial.level1Segment, SEGMENTS.length - 1)].id);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [runId, setRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [view, setView] = useState<ProgressView | null>(null);
  const [missed, setMissed] = useState<ProgressView["missed"]>([]);
  const started = useRef(Date.now());

  const segment = segmentById(segmentId) ?? SEGMENTS[0];

  function applyView(next: ProgressView) {
    setView(next);
    setMissed(next.missed);
    setStudent((prev) => ({
      ...prev,
      coins: next.coins,
      stars: next.stars,
      streak: next.streak,
      streakShields: next.shields,
      level1Segment: next.segmentIndex,
      level1Passed: next.levelPassed,
      companionStage: next.companionStage,
    }));
  }

  function goNext(next: ProgressView) {
    if (next.segmentIndex >= SEGMENTS.length) {
      setPhase("cleared");
      return;
    }
    const following = SEGMENTS[next.segmentIndex];
    if (!following) {
      setPhase("cleared");
      return;
    }
    setSegmentId(following.id);
    setPhase("brief");
  }

  async function begin() {
    setError(null);
    unlockAudio();
    sfx("tap");
    started.current = Date.now();
    if (segment.type === "teach") {
      setPhase("teach");
      return;
    }
    setPending(true);
    const result = await postJson<{ runId: string; questions: Question[] }>("/api/level/start", { segmentId: segment.id });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRunId(result.data.runId);
    setQuestions(result.data.questions);
    setPhase("game");
  }

  async function finishTeach() {
    const wasPassed = student.level1Passed;
    const result = await postJson<ProgressView>("/api/level/teach", {
      segmentId: segment.id,
      durationMs: Date.now() - started.current,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyView(result.data);
    sfx("coin");
    if (!wasPassed && result.data.sessionBreak) setPhase("break");
    else goNext(result.data);
  }

  async function finishGame(answers: Answer[]) {
    if (!runId) return;
    const wasPassed = student.level1Passed;
    const result = await postJson<ProgressView>("/api/level/finish", {
      runId,
      answers,
      durationMs: Date.now() - started.current,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyView(result.data);
    if (segment.type === "check" && result.data.passed && !wasPassed) {
      setPhase("celebrate");
      return;
    }
    if (segment.type === "check" && !result.data.passed) {
      setPhase("fail");
      return;
    }
    if (!wasPassed && result.data.sessionBreak) setPhase("break");
    else goNext(result.data);
  }

  return (
    <div className="level-shell">
      <header className="hud">
        <Link href="/play" className="text-btn">Map</Link>
        <span>{student.coins} coins</span>
        <span>{student.stars} stars</span>
        <span>{student.streak} day streak</span>
        <span>{student.streakShields} shield</span>
        <SoundButton />
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {phase === "brief" ? (
        <section className="activity">
          <p className="eyebrow">Part {Math.min(student.level1Segment + 1, SEGMENTS.length)} of {SEGMENTS.length}</p>
          <h1>{segment.title}</h1>
          <p className="lede">{segment.blurb}</p>
          <p className="fine">About {segment.minutes} minutes.</p>
          {"letters" in segment ? (
            <p className="glyph-row">
              {segment.letters.map((id) => {
                const letter = letterById(id);
                return letter ? <span key={id} className="glyph" lang="pa">{letter.glyph}</span> : null;
              })}
            </p>
          ) : null}
          <button type="button" className="start-btn" data-testid="begin-segment" disabled={pending} onClick={() => void begin()}>
            {pending ? "Loading..." : "Begin"}
          </button>
        </section>
      ) : null}
      {phase === "teach" && segment.type === "teach" ? <TeachDeck letterIds={segment.letters} onDone={() => void finishTeach()} /> : null}
      {phase === "game" && segment.type === "pop" ? <SoundPop questions={questions} onDone={(answers) => void finishGame(answers)} /> : null}
      {phase === "game" && segment.type === "catch" ? <LetterCatch questions={questions} onDone={(answers) => void finishGame(answers)} /> : null}
      {phase === "game" && segment.type === "check" ? <LetterCheck questions={questions} onDone={(answers) => void finishGame(answers)} /> : null}
      {phase === "break" ? (
        <section className="activity">
          <h2>That is a good place to stop</h2>
          <p className="lede">Short sessions stick. Your streak is saved{view?.shieldUsed ? ", and your shield covered a missed day" : ""}.</p>
          <Link className="start-btn" href="/play">Done for today</Link>
          <button type="button" className="text-btn" onClick={() => view && goNext(view)}>Keep going</button>
        </section>
      ) : null}
      {phase === "fail" ? (
        <section className="activity">
          <h2>Not yet. Listen once more.</h2>
          <p className="lede">{view ? `${view.correct} of ${view.total}. Eight correct opens the next land.` : "Eight correct opens the next land."}</p>
          <ul className="miss-list">
            {missed.map((letter) => (
              <li key={letter.id}><span className="pa" lang="pa">{letter.glyph}</span> {letter.name}</li>
            ))}
          </ul>
          <button type="button" className="start-btn" onClick={() => { setPhase("brief"); setSegmentId("check"); }}>
            Try the check again
          </button>
        </section>
      ) : null}
      {phase === "celebrate" && view ? (
        <Celebration
          stars={Math.max(view.starsAwarded, 1)}
          coins={view.coinsAwarded}
          chestCoins={view.chestCoins}
          hatched={view.hatched}
          companion={student.companion}
          shieldGranted={view.shieldGranted}
          shieldUsed={view.shieldUsed}
          streak={view.streak}
        />
      ) : null}
      {phase === "cleared" ? (
        <section className="activity">
          <h2>Village Gate is clear</h2>
          <p className="lede">Mango Orchard is unlocked. The lessons for that land are still being built, and your reading is saved.</p>
          <Link className="start-btn" href="/play">Back to the map</Link>
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setSegmentId("teach-1");
              setPhase("brief");
            }}
          >
            Practice the letters again
          </button>
        </section>
      ) : null}
    </div>
  );
}
