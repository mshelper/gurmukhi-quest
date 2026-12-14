"use client";

import Link from "next/link";
import { useState } from "react";
import { SoundButton } from "./sound";

export function SiteHeader({ studentName }: { studentName?: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="mark" aria-hidden="true">
          <span className="pa">ੴ</span>
        </span>
        <span>
          <strong>Gurmukhi Quest</strong>
          <small className="pa" lang="pa">ਗੁਰਮੁਖੀ ਦੀ ਖੇਡ</small>
        </span>
      </Link>
      <nav className="desk-nav">
        {studentName ? <Link href="/play">{studentName}</Link> : null}
        <Link href="/join">I have a class code</Link>
        <Link href="/teacher/login">Teacher login</Link>
        <SoundButton />
      </nav>
      <button type="button" className="menu-btn" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Menu
      </button>
      {open ? (
        <div className="mobile-sheet">
          {studentName ? <Link href="/play" onClick={() => setOpen(false)}>{studentName}</Link> : null}
          <Link href="/join" onClick={() => setOpen(false)}>I have a class code</Link>
          <Link href="/teacher/login" onClick={() => setOpen(false)}>Teacher login</Link>
          <SoundButton />
        </div>
      ) : null}
    </header>
  );
}
