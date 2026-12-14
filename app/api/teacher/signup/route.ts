import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { issueTeacherSession, COOKIE_TEACHER } from "@/lib/auth";
import { randomCode } from "@/lib/codes";
import { TEACHER_MAX_AGE } from "@/lib/crypto";
import { cookieBase, json, limited, markHit, ONE_HOUR, readJson, sameOrigin, clientIp } from "@/lib/http";
import { cleanEmail, cleanPassword, cleanPersonName, cleanTz } from "@/lib/names";
import { StoreError } from "@/lib/models";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  if (!body) return json({ error: "Something was off with that request." }, 400);
  const email = cleanEmail(body.email);
  const password = cleanPassword(body.password);
  const displayName = cleanPersonName(body.displayName);
  const className = cleanPersonName(body.className, 48);
  const tz = cleanTz(body.timeZone);
  if (!email) return json({ error: "Enter a real email address." }, 400);
  if (!password) return json({ error: "Password needs to be 8 to 72 characters." }, 400);
  if (!displayName) return json({ error: "Add your name so the class knows who you are." }, 400);
  if (!className) return json({ error: "Give the class a name." }, 400);

  const ip = clientIp(req);
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const token = await withStore(async (store) => {
      if (await limited(store, "signup-ip", ip, 8, ONE_HOUR)) {
        return { error: "Too many tries. Wait a bit and try again.", status: 429 as const };
      }
      await markHit(store, "signup-ip", ip);
      const now = new Date().toISOString();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const teacher = {
            id: randomUUID(),
            email,
            passwordHash,
            displayName,
            tz,
            createdAt: now,
          };
          const klass = {
            id: randomUUID(),
            teacherId: teacher.id,
            name: className,
            code: randomCode(),
            createdAt: now,
            updatedAt: now,
          };
          await store.createTeacherAndClass({ teacher, klass });
          const session = await issueTeacherSession(store, teacher.id, klass.id);
          return { token: session, code: klass.code };
        } catch (error) {
          if (error instanceof StoreError && error.code === "code-taken") continue;
          throw error;
        }
      }
      return { error: "Could not make a class code. Try again.", status: 500 as const };
    });
    if ("error" in token) return json({ error: token.error }, token.status);
    const jar = await cookies();
    jar.set(COOKIE_TEACHER, token.token, await cookieBase(TEACHER_MAX_AGE));
    return json({ ok: true, code: token.code });
  } catch (error) {
    if (error instanceof StoreError && error.code === "email-taken") {
      await withStore((store) => markHit(store, "signup-ip", ip));
      return json({ error: error.message }, 400);
    }
    throw error;
  }
}
