"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { letterById } from "@/lib/curriculum";
import type { Question } from "@/lib/models";
import { Companion } from "./portrait";
import { playLetter, sfx } from "./sound";
import type { CompanionId } from "@/lib/names";

export type Answer = { questionId: string; choiceId: string };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return reduced;
}

export function TeachDeck({
  letterIds,
  onDone,
}: {
  letterIds: string[];
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const letter = letterById(letterIds[index]);
  useEffect(() => {
    setHeard(false);
    if (!letter) return;
    void playLetter(letter.id).then((ok) => setHeard(ok));
  }, [letter]);
  if (!letter) return null;
  const last = index === letterIds.length - 1;
  return (
    <div className="activity">
      <p className="eyebrow">Letter {index + 1} of {letterIds.length}</p>
      <button type="button" className="speaker" data-testid="teach-sound" onClick={() => void playLetter(letter.id).then((ok) => setHeard(ok))}>
        Play the sound
      </button>
      <p className="glyph" lang="pa">{letter.glyph}</p>
      <h2>{letter.name} <span className="pa" lang="pa">{letter.namePa}</span></h2>
      <p className="lede">{letter.note}</p>
      <p className="anchor">
        <span className="pa" lang="pa">{letter.anchor}</span>
        <span>{letter.anchorEn}</span>
      </p>
      {!heard ? <p className="fine">Tap the sound button if it did not play. The name is {letter.name}.</p> : null}
      <button
        type="button"
        className="start-btn"
        data-testid="teach-next"
        onClick={() => {
          sfx("tap");
          if (last) onDone();
          else setIndex((value) => value + 1);
        }}
      >
        {last ? "Practice" : "Next letter"}
      </button>
    </div>
  );
}

export function SoundPop({ questions, onDone }: { questions: Question[]; onDone: (answers: Answer[]) => void }) {
  const [round, setRound] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [combo, setCombo] = useState(0);
  const [locked, setLocked] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [status, setStatus] = useState("");
  const question = questions[round];

  useEffect(() => {
    if (!question) return;
    setReveal(false);
    setStatus("");
    void playLetter(question.targetId).then((ok) => {
      if (!ok) setReveal(true);
    });
  }, [question]);

  if (!question) return null;

  function choose(choiceId: string) {
    if (locked) return;
    setLocked(true);
    const correct = choiceId === question.targetId;
    const nextCombo = correct ? combo + 1 : 0;
    setCombo(nextCombo);
    setStatus(correct ? (nextCombo >= 3 ? `${nextCombo} in a row` : "Correct") : `That was ${question.promptName}`);
    sfx(correct ? "pop" : "bad");
    if (correct && nextCombo % 3 === 0) sfx("coin");
    const nextAnswers = [...answers, { questionId: question.id, choiceId }];
    window.setTimeout(() => {
      if (round + 1 >= questions.length) onDone(nextAnswers);
      else {
        setAnswers(nextAnswers);
        setRound((value) => value + 1);
        setLocked(false);
      }
    }, 650);
  }

  return (
    <div className="activity">
      <p className="eyebrow">Sound Pop · {round + 1} of {questions.length}</p>
      <button type="button" className="speaker" onClick={() => void playLetter(question.targetId).then((ok) => setReveal(!ok))}>
        Hear it again
      </button>
      <h2>{reveal ? `Find ${question.promptName}` : "Pop the letter you hear"}</h2>
      <div className="bubble-row" aria-live="polite">
        {question.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className="bubble"
            data-testid={`choice-${choice.id}`}
            disabled={locked}
            onClick={() => choose(choice.id)}
          >
            <span className="glyph" lang="pa">{choice.glyph}</span>
          </button>
        ))}
      </div>
      <p className="status-line">{status}</p>
    </div>
  );
}

export function LetterCatch({ questions, onDone }: { questions: Question[]; onDone: (answers: Answer[]) => void }) {
  const reduced = useReducedMotion();
  const [round, setRound] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [locked, setLocked] = useState(false);
  const [status, setStatus] = useState("");
  const question = questions[round];
  const answersRef = useRef(answers);
  const lockedRef = useRef(false);
  answersRef.current = answers;
  lockedRef.current = locked;

  useEffect(() => {
    if (!question) return;
    setStatus("");
    void playLetter(question.targetId);
    if (reduced) return;
    const timer = window.setTimeout(() => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      setLocked(true);
      setStatus("It slipped past. Listen again.");
      sfx("bad");
      const nextAnswers = [...answersRef.current, { questionId: question.id, choiceId: "" }];
      window.setTimeout(() => {
        if (round + 1 >= questions.length) onDone(nextAnswers);
        else {
          setAnswers(nextAnswers);
          setRound((value) => value + 1);
          lockedRef.current = false;
          setLocked(false);
        }
      }, 600);
    }, 5600);
    return () => window.clearTimeout(timer);
  }, [question, onDone, questions.length, reduced, round]);

  if (!question) return null;

  function choose(choiceId: string) {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    const correct = choiceId === question.targetId;
    setStatus(correct ? "Caught" : `That was ${question.promptName}`);
    sfx(correct ? "ok" : "bad");
    const nextAnswers = [...answersRef.current, { questionId: question.id, choiceId }];
    window.setTimeout(() => {
      if (round + 1 >= questions.length) onDone(nextAnswers);
      else {
        setAnswers(nextAnswers);
        setRound((value) => value + 1);
        lockedRef.current = false;
        setLocked(false);
      }
    }, 550);
  }

  return (
    <div className="activity">
      <p className="eyebrow">Letter Catch · {round + 1} of {questions.length}</p>
      <h2>Catch the letter that says {question.promptName}</h2>
      <button type="button" className="speaker" onClick={() => void playLetter(question.targetId)}>
        Hear the name
      </button>
      <div className={`catch-row ${reduced ? "still" : ""}`}>
        {question.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className="falling"
            data-testid={`choice-${choice.id}`}
            disabled={locked}
            onClick={() => choose(choice.id)}
          >
            <span className="glyph" lang="pa">{choice.glyph}</span>
          </button>
        ))}
      </div>
      <p className="status-line" aria-live="polite">{status}</p>
    </div>
  );
}

export function LetterCheck({ questions, onDone }: { questions: Question[]; onDone: (answers: Answer[]) => void }) {
  const [round, setRound] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [locked, setLocked] = useState(false);
  const [status, setStatus] = useState("");
  const question = questions[round];

  useEffect(() => {
    if (!question || question.mode === "name") return;
    void playLetter(question.targetId);
  }, [question]);

  if (!question) return null;

  function choose(choiceId: string) {
    if (locked) return;
    setLocked(true);
    const correct = choiceId === question.targetId;
    setStatus(correct ? "Correct" : `That one says ${question.promptName}`);
    sfx(correct ? "ok" : "bad");
    if (!correct) void playLetter(question.targetId);
    const nextAnswers = [...answers, { questionId: question.id, choiceId }];
    window.setTimeout(() => {
      if (round + 1 >= questions.length) onDone(nextAnswers);
      else {
        setAnswers(nextAnswers);
        setRound((value) => value + 1);
        setLocked(false);
        setStatus("");
      }
    }, correct ? 450 : 900);
  }

  return (
    <div className="activity">
      <p className="eyebrow">Check · {round + 1} of {questions.length}</p>
      {question.mode === "name" ? (
        <h2>Which letter says {question.promptName}?</h2>
      ) : (
        <h2>Tap the letter you hear</h2>
      )}
      <button type="button" className="speaker" onClick={() => void playLetter(question.targetId)}>
        Play the sound
      </button>
      <div className="check-grid">
        {question.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className="check-letter"
            data-testid={`choice-${choice.id}`}
            disabled={locked}
            onClick={() => choose(choice.id)}
          >
            <span className="glyph" lang="pa">{choice.glyph}</span>
          </button>
        ))}
      </div>
      <p className="status-line" aria-live="polite">{status}</p>
    </div>
  );
}

export function Celebration({
  stars,
  coins,
  chestCoins,
  hatched,
  companion,
  shieldGranted,
  shieldUsed,
  streak,
}: {
  stars: number;
  coins: number;
  chestCoins: number;
  hatched: boolean;
  companion: CompanionId;
  shieldGranted: boolean;
  shieldUsed: boolean;
  streak: number;
}) {
  useEffect(() => {
    sfx("fanfare");
  }, []);
  return (
    <div className="activity celebrate" data-testid="celebration">
      <p className="eyebrow">Village Gate</p>
      <h2>Village Gate is open</h2>
      <p className="stars" aria-label={`${stars} stars`}>{"★".repeat(stars)}{"☆".repeat(Math.max(0, 3 - stars))}</p>
      <p className="lede">You earned {coins} coins. Mango Orchard is unlocked, and those lessons are on the way.</p>
      {hatched ? (
        <div className="hatch">
          <Companion kind={companion} stage="hatchling" size={120} />
          <p>Your egg hatched.</p>
        </div>
      ) : null}
      {chestCoins > 0 ? (
        <div className="chest" data-testid="chest">
          <strong>Mystery chest</strong>
          <p>+{chestCoins} coins</p>
          {shieldGranted ? <p>A streak shield is back in your pocket.</p> : null}
        </div>
      ) : null}
      <p className="fine">
        {shieldUsed ? "Your streak shield saved today. " : ""}
        Streak: {streak} {streak === 1 ? "day" : "days"}.
      </p>
      <Link className="start-btn" href="/play">Back to the map</Link>
    </div>
  );
}
