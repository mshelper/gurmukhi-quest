import { cookies } from "next/headers";
import { COOKIE_TEACHER, issueTeacherSession } from "@/lib/auth";
import { TEACHER_MAX_AGE } from "@/lib/crypto";
import { DEMO_TEACHER_ID, ensureDemoClass } from "@/lib/demo-class";
import { isDemoMode } from "@/lib/env";
import { cookieBase, json, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  if (!isDemoMode()) return json({ error: "The demo class is off once a database is connected." }, 404);
  const ready = await withStore(async (store) => {
    const klass = await ensureDemoClass(store);
    if (!klass) return null;
    const token = await issueTeacherSession(store, DEMO_TEACHER_ID, klass.id);
    return token;
  });
  if (!ready) return json({ error: "The demo class is off once a database is connected." }, 404);
  const jar = await cookies();
  jar.set(COOKIE_TEACHER, ready, await cookieBase(TEACHER_MAX_AGE));
  return json({ ok: true });
}
