import { cookies } from "next/headers";
import { COOKIE_DEVICE, COOKIE_STUDENT, issueStudentSession } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { TEN_MINUTES, cookieBase, json, limited, readJson, sameOrigin } from "@/lib/http";
import { withStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "That request was blocked." }, 403);
  const body = await readJson(req);
  const studentId = typeof body?.studentId === "string" ? body.studentId : "";
  if (!studentId || studentId.length > 80) return json({ error: "That name is not in this class." }, 404);
  const jar = await cookies();
  const deviceToken = jar.get(COOKIE_DEVICE)?.value;
  if (!deviceToken) return json({ error: "Enter your class code first." }, 401);

  const result = await withStore(async (store) => {
    const device = await store.findDevice(hashToken(deviceToken));
    if (!device) return { error: "Enter your class code first.", status: 401 as const };
    if (await limited(store, "select-student", device.id, 40, TEN_MINUTES)) {
      return { error: "Too many tries. Wait a few minutes and try again.", status: 429 as const };
    }
    const student = await store.findStudentInClass(device.classId, studentId);
    if (!student) return { error: "That name is not in this class.", status: 404 as const };
    const token = await issueStudentSession(store, student.id, student.classId);
    return { token };
  });
  if ("error" in result) return json({ error: result.error }, result.status);
  jar.set(COOKIE_STUDENT, result.token, await cookieBase());
  return json({ ok: true });
}
