import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { COOKIE_DEVICE } from "@/lib/auth";
import { normalizeCode } from "@/lib/codes";
import { DEVICE_MAX_AGE, hashToken, newToken } from "@/lib/crypto";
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
import { DEMO_CLASS_CODE, ensureDemoClass } from "@/lib/demo-class";
import { isDemoMode } from "@/lib/env";
import { cleanTz } from "@/lib/names";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

const BAD = "That class code did not work. Check the letters and try again.";
const LIMITED = "Too many tries. Wait a few minutes and try again.";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  if (!body) return json({ error: "Something was off with that request." }, 400);
  const code = normalizeCode(body.code);
  const tz = cleanTz(body.timeZone);
  const ip = clientIp(req);
  const jar = await cookies();
  const previous = jar.get(COOKIE_DEVICE)?.value;

  const previewCode = isDemoMode() && code === DEMO_CLASS_CODE;

  const result = await withStore(async (store) => {
    if (!previewCode && (await limited(store, "code-ip", ip, 8, TEN_MINUTES))) {
      return { error: LIMITED, status: 429 as const };
    }
    if (!previewCode && code && (await limited(store, "code", code, 12, TEN_MINUTES))) {
      return { error: LIMITED, status: 429 as const };
    }
    if (previewCode) await ensureDemoClass(store);
    const klass = code ? await store.findClassByCode(code) : null;
    if (!klass) {
      await markHit(store, "code-ip", ip);
      if (code) await markHit(store, "code", code);
      return { error: BAD, status: 400 as const };
    }
    if (previous) await store.deleteDevice(hashToken(previous));
    const minted = newToken();
    const now = new Date().toISOString();
    await store.createDevice({
      id: randomUUID(),
      classId: klass.id,
      tokenHash: minted.hash,
      tz,
      createdAt: now,
      lastSeenAt: now,
    });
    const students = await store.listPublicStudents(klass.id);
    return { token: minted.token, className: klass.name, students };
  });

  if ("error" in result) {
    if (result.status === 400) await new Promise((resolve) => setTimeout(resolve, 250));
    return json({ error: result.error }, result.status);
  }
  jar.set(COOKIE_DEVICE, result.token, await cookieBase(DEVICE_MAX_AGE));
  return json({ className: result.className, students: result.students });
}
