import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { COOKIE_TEACHER, issueTeacherSession } from "@/lib/auth";
import { TEACHER_MAX_AGE } from "@/lib/crypto";
import { cleanEmail, cleanPassword } from "@/lib/names";
import {
  TEN_MINUTES,
  clientIp,
  cookieBase,
  json,
  limited,
  markHit,
  readJson,
  sameOrigin,
} from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

const BAD = "Email or password is not right.";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  if (!body) return json({ error: "Something was off with that request." }, 400);
  const email = cleanEmail(body.email);
  const password = cleanPassword(body.password);
  if (!email || !password) return json({ error: BAD }, 400);
  const ip = clientIp(req);

  const result = await withStore(async (store) => {
    if ((await limited(store, "login-ip", ip, 8, TEN_MINUTES)) || (await limited(store, "login-email", email, 8, TEN_MINUTES))) {
      return { error: "Too many tries. Wait a few minutes and try again.", status: 429 as const };
    }
    const teacher = await store.findTeacherByEmail(email);
    const hash = teacher?.passwordHash ?? (await bcrypt.hash("not-a-real-password", 10));
    const match = await bcrypt.compare(password, hash);
    if (!teacher || !match) {
      await markHit(store, "login-ip", ip);
      await markHit(store, "login-email", email);
      return { error: BAD, status: 400 as const };
    }
    const bundle = await store.loadTeacherBundle(teacher.id);
    const token = await issueTeacherSession(store, teacher.id, bundle?.klass.id ?? null);
    return { token };
  });

  if ("error" in result) return json({ error: result.error }, result.status);
  const jar = await cookies();
  jar.set(COOKIE_TEACHER, result.token, await cookieBase(TEACHER_MAX_AGE));
  return json({ ok: true });
}
