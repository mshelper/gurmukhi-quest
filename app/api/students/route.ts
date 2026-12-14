import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { COOKIE_DEVICE, COOKIE_STUDENT, issueStudentSession } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { ONE_HOUR, cookieBase, json, limited, readJson, sameOrigin } from "@/lib/http";
import { cleanLook, cleanTz, normalizeDisplayName } from "@/lib/names";
import { StoreError, type Student } from "@/lib/models";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  if (!body) return json({ error: "Something was off with that request." }, 400);
  const name = normalizeDisplayName(body.displayName);
  const look = cleanLook(body);
  if (!name) return json({ error: "Use 2 to 18 letters for a nickname." }, 400);
  if (!look) return json({ error: "Pick a companion and a look." }, 400);
  const jar = await cookies();
  const deviceToken = jar.get(COOKIE_DEVICE)?.value;
  if (!deviceToken) return json({ error: "Enter your class code first." }, 401);

  try {
    const token = await withStore(async (store) => {
      const device = await store.findDevice(hashToken(deviceToken));
      if (!device) return { error: "Enter your class code first.", status: 401 as const };
      if (await limited(store, "create-student", device.id, 10, ONE_HOUR)) {
        return { error: "Too many new names on this device. Wait a bit and try again.", status: 429 as const };
      }
      const now = new Date().toISOString();
      const student: Student = {
        id: randomUUID(),
        classId: device.classId,
        displayName: name.display,
        nameKey: name.key,
        companion: look.companion,
        companionStage: "egg",
        hair: look.hair,
        outfit: look.outfit,
        skin: look.skin,
        coins: 0,
        stars: 0,
        streak: 0,
        streakShields: 1,
        lastPlayedOn: null,
        lastPlayedAt: null,
        tz: device.tz || cleanTz(body.timeZone),
        highestLevel: 1,
        level1Segment: 0,
        level1Passed: false,
        level1Stars: 0,
        level1BestPercent: 0,
        chestOpened: false,
        createdAt: now,
      };
      await store.createStudent(student);
      const session = await issueStudentSession(store, student.id, student.classId);
      return { token: session };
    });
    if ("error" in token) return json({ error: token.error }, token.status);
    jar.set(COOKIE_STUDENT, token.token, await cookieBase());
    return json({ ok: true });
  } catch (error) {
    if (error instanceof StoreError) return json({ error: error.message }, error.code === "full" ? 400 : 400);
    throw error;
  }
}
