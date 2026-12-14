import { cookies } from "next/headers";
import { COOKIE_STUDENT } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { finishRun } from "@/lib/game-service";
import { json, readJson, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

function cleanAnswers(input: unknown): { questionId: string; choiceId: string }[] | null {
  if (!Array.isArray(input) || input.length > 20) return null;
  const answers: { questionId: string; choiceId: string }[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const questionId = (item as { questionId?: unknown }).questionId;
    const choiceId = (item as { choiceId?: unknown }).choiceId;
    if (typeof questionId !== "string" || typeof choiceId !== "string") return null;
    if (questionId.length > 48 || choiceId.length > 48) return null;
    answers.push({ questionId, choiceId });
  }
  return answers;
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  const runId = typeof body?.runId === "string" ? body.runId : "";
  const answers = cleanAnswers(body?.answers);
  const durationMs = typeof body?.durationMs === "number" ? body.durationMs : 0;
  if (!runId || !answers) return json({ error: "Something was off with that request." }, 400);
  const jar = await cookies();
  const token = jar.get(COOKIE_STUDENT)?.value;
  if (!token) return json({ error: "Your session ended. Tap your name again." }, 401);
  const result = await withStore(async (store) => {
    const session = await store.findSession(hashToken(token));
    if (!session?.studentId || !session.classId) return { error: "Your session ended. Tap your name again." };
    return finishRun(store, session.studentId, session.classId, runId, answers, durationMs);
  });
  if ("error" in result) return json({ error: result.error }, 400);
  return json(result.view);
}
