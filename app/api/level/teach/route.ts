import { cookies } from "next/headers";
import { COOKIE_STUDENT } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { completeTeach } from "@/lib/game-service";
import { json, readJson, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  const segmentId = typeof body?.segmentId === "string" ? body.segmentId : "";
  const durationMs = typeof body?.durationMs === "number" ? body.durationMs : 0;
  const jar = await cookies();
  const token = jar.get(COOKIE_STUDENT)?.value;
  if (!token) return json({ error: "Your session ended. Tap your name again." }, 401);
  const result = await withStore(async (store) => {
    const session = await store.findSession(hashToken(token));
    if (!session?.studentId || !session.classId) return { error: "Your session ended. Tap your name again." };
    return completeTeach(store, session.studentId, session.classId, segmentId, durationMs);
  });
  if ("error" in result) return json({ error: result.error }, 400);
  return json(result.view);
}
