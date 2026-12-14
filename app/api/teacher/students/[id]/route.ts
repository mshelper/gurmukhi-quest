import { cookies } from "next/headers";
import { COOKIE_TEACHER } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { json, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const { id } = await ctx.params;
  if (!id || id.length > 80) return json({ error: "That reader was not found." }, 404);
  const jar = await cookies();
  const token = jar.get(COOKIE_TEACHER)?.value;
  if (!token) return json({ error: "Log in again." }, 401);
  const removed = await withStore(async (store) => {
    const session = await store.findSession(hashToken(token));
    if (!session?.teacherId) return false;
    return store.deleteStudentForTeacher(session.teacherId, id);
  });
  if (!removed) return json({ error: "That reader was not found." }, 404);
  return json({ ok: true });
}
