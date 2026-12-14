"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { DashboardData, RosterRow } from "@/lib/dashboard";
import { deleteJson, postJson } from "./client-api";
import { Avatar } from "./portrait";

const views = [
  ["class", "My class"],
  ["students", "Students"],
  ["letters", "Letters"],
  ["board", "Leaderboard"],
  ["settings", "Settings"],
] as const;

type View = (typeof views)[number][0];

export function Dashboard({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [view, setView] = useState<View>("class");
  const [filter, setFilter] = useState<"all" | "help" | "stars">("all");
  const [code, setCode] = useState(data.code);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const list = [...data.roster];
    if (filter === "help") return list.filter((row) => row.needsHelp);
    if (filter === "stars") return list.filter((row) => row.stars > 0).sort((a, b) => b.stars - a.stars);
    return list;
  }, [data.roster, filter]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setError("Could not copy. Select the code and copy it yourself.");
    }
  }

  async function newCode() {
    if (!window.confirm("Make a new class code? The old code stops working for new devices. Kids already on a remembered device can keep playing.")) return;
    setBusy(true);
    const result = await postJson<{ code: string }>("/api/teacher/class-code");
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCode(result.data.code);
  }

  async function remove(row: RosterRow) {
    setBusy(true);
    const result = await deleteJson(`/api/teacher/students/${row.id}`);
    setBusy(false);
    setConfirmId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  async function signOut() {
    await postJson("/api/teacher/logout");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="dash">
      <aside className="dash-side">
        <Link className="brand" href="/">
          <span className="mark" aria-hidden="true"><span className="pa">ੴ</span></span>
          <span><strong>Gurmukhi Quest</strong><small>Teacher</small></span>
        </Link>
        <nav>
          {views.map(([id, label]) => (
            <button key={id} type="button" className={view === id ? "on" : ""} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <strong>{data.teacherName}</strong>
          <button type="button" onClick={() => void signOut()}>Sign out</button>
        </div>
      </aside>
      <main className="dash-main">
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {view === "settings" ? (
          <section className="panel">
            <h1>Settings</h1>
            <p>Signed in as {data.teacherName}. Class: {data.className}.</p>
            <p>
              {data.storage === "demo"
                ? "This preview is in demo mode. The class lives in this browser only."
                : "This class is saved in your database and can be opened on other devices."}
            </p>
            <p>To turn on real saving, set <code>DATABASE_URL</code> and <code>AUTH_SECRET</code> on the Vercel project, then redeploy.</p>
            <p>Letter sounds are placeholder machine speech. Replace the mp3 files in public/audio/letters when you have native recordings.</p>
            <button type="button" className="start-btn" onClick={() => void signOut()}>Sign out</button>
          </section>
        ) : null}
        {view === "letters" ? (
          <section className="panel">
            <h1>Letters they keep missing</h1>
            <p>A letter shows up here when a reader misses it on at least two tries and is under 70 percent. The games bring those letters back more often.</p>
            <Tricky data={data} />
          </section>
        ) : null}
        {view === "board" ? (
          <section className="panel">
            <h1>Top readers this week</h1>
            <ReaderList data={data} />
          </section>
        ) : null}
        {view === "class" || view === "students" ? (
          <>
            <header className="dash-head">
              <div>
                <h1>Sat Sri Akal. Here is your class.</h1>
                <p>{data.className} · {data.studentCount} {data.studentCount === 1 ? "student" : "students"} · Week of {data.weekLabel}</p>
              </div>
              <div className="code-card">
                <span>Class code</span>
                <strong data-testid="dash-code">{code}</strong>
                <div>
                  <button type="button" onClick={() => void copyCode()}>{copied ? "Copied" : "Copy"}</button>
                  <button type="button" onClick={() => void newCode()} disabled={busy}>New code</button>
                </div>
              </div>
            </header>
            {view === "class" ? (
              <section className="stat-grid">
                <article><strong>{data.studentCount}</strong><span>Students</span></article>
                <article><strong>Level {data.averageLevel}</strong><span>Average level</span></article>
                <article><strong>{data.playedToday} of {data.studentCount}</strong><span>Played today</span></article>
                <article><strong>{data.avgTime}</strong><span>Avg. time this week</span></article>
              </section>
            ) : null}
            <section className="roster-panel">
              <div className="roster-tools">
                <h2>{view === "students" ? "Students" : "Class roster"}</h2>
                <div>
                  <button type="button" className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All</button>
                  <button type="button" className={filter === "help" ? "on" : ""} onClick={() => setFilter("help")}>Needs help</button>
                  <button type="button" className={filter === "stars" ? "on" : ""} onClick={() => setFilter("stars")}>Top stars</button>
                </div>
              </div>
              {rows.length === 0 ? <p className="fine">No readers in this view yet. Kids join with the class code, then tap their name.</p> : null}
              <div className="roster-table">
                {rows.map((row) => (
                  <article key={row.id} className="roster-row" data-testid={`student-${row.displayName}`}>
                    <Avatar hair={row.hair} outfit={row.outfit} skin={row.skin} size={46} />
                    <div>
                      <strong>{row.displayName}</strong>
                      <small>{row.levelName}</small>
                    </div>
                    <span className="level-pill">{row.level}</span>
                    <span>{row.stars} stars</span>
                    <span>{row.streak === 1 ? "1 day" : `${row.streak} days`}</span>
                    <span className="missing">
                      {row.missing.length === 0 ? (row.lastPlayedAt ? "All good" : "Not yet") : row.missing.map((letter) => (
                        <b key={letter.id} className="pa" lang="pa">{letter.glyph}</b>
                      ))}
                    </span>
                    <span>{row.lastPlayed}</span>
                    {confirmId === row.id ? (
                      <span className="confirm">
                        Remove {row.displayName}?
                        <button type="button" onClick={() => void remove(row)} disabled={busy}>Remove</button>
                        <button type="button" onClick={() => setConfirmId(null)}>Keep</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmId(row.id)}>Remove</button>
                    )}
                  </article>
                ))}
              </div>
            </section>
            {view === "class" ? (
              <section className="side-cards">
                <Tricky data={data} />
                <article className="trophy">
                  <h2>Weekly class trophy</h2>
                  <p>{data.daysLeft === 0 ? "Last day." : `${data.daysLeft} days left.`} Class goal: {data.trophyGoal} stars.</p>
                  <div className="bar"><span style={{ width: `${Math.min(100, (data.weeklyStars / data.trophyGoal) * 100)}%` }} /></div>
                  <p>{data.weeklyStars} stars so far</p>
                </article>
                <ReaderList data={data} />
              </section>
            ) : null}
          </>
        ) : null}
      </main>
    </div>
  );
}

function Tricky({ data }: { data: DashboardData }) {
  return (
    <article className="panel tight">
      <h2>Class tricky letters</h2>
      {data.tricky.length === 0 ? <p>No tricky letters yet. They show up once kids start reading.</p> : (
        <ul className="tricky">
          {data.tricky.map((letter) => (
            <li key={letter.id}><span className="pa" lang="pa">{letter.glyph}</span><small>{letter.kids} {letter.kids === 1 ? "kid" : "kids"}</small></li>
          ))}
        </ul>
      )}
    </article>
  );
}

function ReaderList({ data }: { data: DashboardData }) {
  return (
    <article className="panel tight">
      <h2>Top readers this week</h2>
      {data.topReaders.length === 0 ? <p>No readers yet.</p> : (
        <ol className="readers">
          {data.topReaders.map((reader, index) => (
            <li key={reader.id}><span>{index + 1} {reader.displayName}</span><b>{reader.stars}</b></li>
          ))}
        </ol>
      )}
    </article>
  );
}
