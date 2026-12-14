"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "./client-api";
import { Avatar, Companion } from "./portrait";
import { CODE_ALPHABET } from "@/lib/code-alphabet";
import { browserTz } from "@/lib/format";
import type { PublicStudent } from "@/lib/models";
import {
  COMPANIONS,
  COMPANION_LABELS,
  HAIRS,
  HAIR_LABELS,
  OUTFITS,
  SKINS,
  type CompanionId,
  type HairId,
  type OutfitId,
  type SkinId,
} from "@/lib/names";

type RosterStudent = PublicStudent;

export function JoinFlow({
  enrolled,
  className,
  roster,
  currentStudentId,
  showPreviewCode = false,
}: {
  enrolled: boolean;
  className: string | null;
  roster: RosterStudent[] | null;
  currentStudentId: string | null;
  showPreviewCode?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"code" | "roster" | "name" | "look">(enrolled ? "roster" : "code");
  const [students, setStudents] = useState<RosterStudent[]>(roster ?? []);
  const [klass, setKlass] = useState(className);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [companion, setCompanion] = useState<CompanionId>("sunny");
  const [hair, setHair] = useState<HairId>("patka");
  const [outfit, setOutfit] = useState<OutfitId>("ember");
  const [skin, setSkin] = useState<SkinId>("golden");

  async function submitCode(next: string) {
    setPending(true);
    setError(null);
    const result = await postJson<{ className: string; students: RosterStudent[] }>("/api/class/enter", {
      code: next,
      timeZone: browserTz(),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setCode("");
      return;
    }
    setKlass(result.data.className);
    setStudents(result.data.students);
    setMode("roster");
    router.refresh();
  }

  function press(letter: string) {
    if (pending) return;
    const next = (code + letter).slice(0, 4);
    setCode(next);
    if (next.length === 4) void submitCode(next);
  }

  async function selectStudent(studentId: string) {
    setPending(true);
    setError(null);
    const result = await postJson("/api/students/select", { studentId });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/play");
    router.refresh();
  }

  async function createStudent() {
    setPending(true);
    setError(null);
    const result = await postJson("/api/students", {
      displayName,
      companion,
      hair,
      outfit,
      skin,
      timeZone: browserTz(),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/play");
    router.refresh();
  }

  async function forget() {
    await postJson("/api/class/forget");
    setMode("code");
    setStudents([]);
    setKlass(null);
    setCode("");
    router.refresh();
  }

  if (mode === "code") {
    return (
      <section className="sheet">
        <p className="eyebrow">Step 1</p>
        <h1>Enter your class code</h1>
        <p className="pa" lang="pa">ਆਪਣਾ ਕਲਾਸ ਕੋਡ ਪਾਓ</p>
        <p className="lede">Your teacher will give you four letters. This device remembers the class after that.</p>
        {showPreviewCode ? <p className="fine" data-testid="preview-code">For a preview, the class code is TEST.</p> : null}
        <div className="code-boxes" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <span key={index} className={code[index] ? "filled" : ""}>
              {code[index] ?? ""}
            </span>
          ))}
        </div>
        <div className="keypad" onKeyDown={(event) => {
          if (event.key === "Backspace") setCode((value) => value.slice(0, -1));
          const letter = event.key.toUpperCase();
          if (CODE_ALPHABET.includes(letter)) press(letter);
        }}>
          {CODE_ALPHABET.split("").map((letter) => (
            <button key={letter} type="button" data-testid={`code-key-${letter}`} onClick={() => press(letter)}>
              {letter}
            </button>
          ))}
          <button type="button" className="wide" onClick={() => setCode((value) => value.slice(0, -1))}>
            Del
          </button>
        </div>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <p className="fine">{pending ? "Checking the code..." : "No email. No password. Just your class."}</p>
      </section>
    );
  }

  if (mode === "name" || mode === "look") {
    return (
      <section className="sheet">
        <button type="button" className="text-btn" onClick={() => setMode(mode === "look" ? "name" : "roster")}>
          Back
        </button>
        <p className="eyebrow">{mode === "name" ? "1 of 2" : "2 of 2"}</p>
        {mode === "name" ? (
          <>
            <h1>What should we call you?</h1>
            <p className="pa" lang="pa">ਤੁਹਾਨੂੰ ਕੀ ਆਖੀਏ?</p>
            <p className="lede">A nickname is perfect. We never ask for email.</p>
            <label className="field">
              <span>Nickname</span>
              <input
                data-testid="name-input"
                value={displayName}
                maxLength={18}
                autoFocus
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </label>
            <p className="field-label">Pick your companion egg</p>
            <div className="choice-row">
              {COMPANIONS.map((id) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`companion-${id}`}
                  className={companion === id ? "pick on" : "pick"}
                  onClick={() => setCompanion(id)}
                >
                  <Companion kind={id} stage="egg" size={72} />
                  <span>{COMPANION_LABELS[id]}</span>
                </button>
              ))}
            </div>
            <p className="fine">It hatches when you finish Village Gate, then grows as you read.</p>
            <button type="button" className="start-btn" disabled={displayName.trim().length < 2} onClick={() => setMode("look")}>
              Next
            </button>
          </>
        ) : (
          <>
            <h1>Pick your look</h1>
            <p className="pa" lang="pa">ਆਪਣਾ ਰੂਪ ਚੁਣੋ</p>
            <div className="preview-row">
              <Avatar hair={hair} outfit={outfit} skin={skin} size={96} title={displayName} />
              <div>
                <strong>{displayName.trim() || "You"}</strong>
                <p>with {COMPANION_LABELS[companion]} the egg</p>
              </div>
              <Companion kind={companion} stage="egg" size={72} />
            </div>
            <div className="choice-row wrap">
              {HAIRS.map((id) => (
                <button key={id} type="button" data-testid={`hair-${id}`} className={hair === id ? "pick on" : "pick"} onClick={() => setHair(id)}>
                  <Avatar hair={id} outfit={outfit} skin={skin} size={56} />
                  <span>{HAIR_LABELS[id]}</span>
                </button>
              ))}
            </div>
            <p className="field-label">Outfit</p>
            <div className="swatches">
              {OUTFITS.map((id) => (
                <button key={id} type="button" data-testid={`outfit-${id}`} className={outfit === id ? "swatch on" : "swatch"} aria-label={id} onClick={() => setOutfit(id)} />
              ))}
            </div>
            <p className="field-label">Skin tone</p>
            <div className="swatches">
              {SKINS.map((id) => (
                <button key={id} type="button" data-testid={`skin-${id}`} className={`swatch skin-${id} ${skin === id ? "on" : ""}`} aria-label={id} onClick={() => setSkin(id)} />
              ))}
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <button type="button" className="start-btn" data-testid="create-character" disabled={pending} onClick={() => void createStudent()}>
              {pending ? "Saving..." : "Enter the gate"}
            </button>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="sheet">
      <p className="eyebrow">{klass ?? "Your class"}</p>
      <h1>Who is playing?</h1>
      <p className="lede">Tap your name to continue, or add a new one. This device already remembers the class.</p>
      <div className="roster-list" data-testid="roster">
        {students.length === 0 ? <p className="fine">Be the first. Add your name and make a character.</p> : null}
        {students.map((student) => (
          <button
            key={student.id}
            type="button"
            className={student.id === currentStudentId ? "person on" : "person"}
            onClick={() => void selectStudent(student.id)}
            disabled={pending}
          >
            <Avatar hair={student.hair} outfit={student.outfit} skin={student.skin} size={54} />
            <span>
              <strong>{student.displayName}</strong>
              <small>{student.id === currentStudentId ? "Continue" : "Tap to play"}</small>
            </span>
            <Companion kind={student.companion} stage={student.companionStage} size={42} />
          </button>
        ))}
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <button type="button" className="start-btn" data-testid="add-name" onClick={() => setMode("name")}>
        Add my name
      </button>
      <button type="button" className="text-btn" onClick={() => void forget()}>
        Use a different class code
      </button>
    </section>
  );
}
