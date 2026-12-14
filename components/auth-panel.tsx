"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { browserTz } from "@/lib/format";
import { postJson } from "./client-api";

export function AuthPanel({ mode, demo = false }: { mode: "login" | "signup"; demo?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const signup = mode === "signup";

  async function openDemo() {
    setPending(true);
    setError(null);
    const result = await postJson("/api/teacher/demo");
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/teacher");
    router.refresh();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await postJson(signup ? "/api/teacher/signup" : "/api/teacher/login", {
      email: form.get("email"),
      password: form.get("password"),
      displayName: form.get("displayName"),
      className: form.get("className"),
      timeZone: browserTz(),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/teacher");
    router.refresh();
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <Link href="/" className="brand">
          <span className="mark" aria-hidden="true"><span className="pa">ੴ</span></span>
          <strong>Gurmukhi Quest</strong>
        </Link>
        <h1>{signup ? "Create your class" : "Teacher login"}</h1>
        <p className="lede">
          {signup
            ? "You get a short class code. Kids join with that code and a nickname. No student email."
            : "Welcome back. Your class code and roster are on the next screen."}
        </p>
        <form onSubmit={onSubmit}>
          {signup ? (
            <>
              <label className="field">Your name<input name="displayName" required minLength={2} data-testid="teacher-name" /></label>
              <label className="field">Class name<input name="className" required minLength={2} placeholder="Sunday class" data-testid="class-name" /></label>
            </>
          ) : null}
          <label className="field">Email<input name="email" type="email" autoComplete="email" required data-testid="teacher-email" /></label>
          <label className="field">Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={8} data-testid="teacher-password" /></label>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="start-btn" type="submit" disabled={pending} data-testid="auth-submit">
            {pending ? "Working..." : signup ? "Create class" : "Log in"}
          </button>
        </form>
        <p className="fine">
          {signup ? <Link href="/teacher/login">I already have a login</Link> : <Link href="/teacher/signup">Create a class</Link>}
        </p>
        {demo && !signup ? (
          <div className="demo-entry">
            <button type="button" className="ghost-btn" data-testid="demo-dashboard" disabled={pending} onClick={() => void openDemo()}>
              View demo dashboard
            </button>
            <p className="fine">Sample class code TEST. No signup needed. Progress stays in this browser.</p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
