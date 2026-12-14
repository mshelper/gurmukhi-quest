import { cookies } from "next/headers";
import { COOKIE_TEACHER } from "@/lib/auth";
import { randomCode } from "@/lib/codes";
import { hashToken } from "@/lib/crypto";
import { json, sameOrigin } from "@/lib/http";
import { DEMO_CLASS_CODE } from "@/lib/demo-class";
import { StoreError } from "@/lib/models";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const jar = await cookies();
  const token = jar.get(COOKIE_TEACHER)?.value;
  if (!token) return json({ error: "Log in again." }, 401);
  try {
    const code = await withStore(async (store) => {
      const session = await store.findSession(hashToken(token));
      if (!session?.teacherId || !session.classId) return null;
      const bundle = await store.loadTeacherBundle(session.teacherId);
      if (store.mode === "demo" && bundle?.klass.code === DEMO_CLASS_CODE) {
        return "fixed";
      }
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const updated = await store.regenerateCode(session.teacherId, session.classId, randomCode());
          return updated?.code ?? null;
        } catch (error) {
          if (error instanceof StoreError && error.code === "code-taken") continue;
          throw error;
        }
      }
      return null;
    });
    if (code === "fixed") return json({ error: "The preview code TEST stays fixed." }, 400);
    if (!code) return json({ error: "Could not make a new code." }, 400);
    return json({ code });
  } catch (error) {
    if (error instanceof StoreError) return json({ error: "Could not make a new code." }, 400);
    throw error;
  }
}
