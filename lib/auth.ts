import "server-only";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { hashToken, newToken, STUDENT_SESSION_MS, TEACHER_MAX_AGE } from "./crypto";
import type { Student } from "./models";
import type { Session } from "./models";
import type { Store } from "./store/memory";
import { withStore } from "./store";

export const COOKIE_DEVICE = "gq_device";
export const COOKIE_STUDENT = "gq_student";
export const COOKIE_TEACHER = "gq_teacher";

export type DeviceContext = {
  deviceId: string;
  classId: string;
  className: string;
  tz: string;
};

export type TeacherContext = {
  teacherId: string;
  classId: string | null;
  displayName: string;
};

async function sessionFrom(store: Store, token: string | undefined, kind: Session["kind"]) {
  if (!token) return null;
  const session = await store.findSession(hashToken(token));
  if (!session || session.kind !== kind) return null;
  return session;
}

export async function getTeacherContext(): Promise<TeacherContext | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_TEACHER)?.value;
  if (!token) return null;
  return withStore(async (store) => {
    const session = await sessionFrom(store, token, "teacher");
    if (!session?.teacherId) return null;
    const teacher = await store.findTeacherById(session.teacherId);
    if (!teacher) return null;
    return { teacherId: teacher.id, classId: session.classId, displayName: teacher.displayName };
  });
}

export async function getStudentContext(): Promise<{ studentId: string; classId: string } | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_STUDENT)?.value;
  if (!token) return null;
  return withStore(async (store) => {
    const session = await sessionFrom(store, token, "student");
    if (!session?.studentId || !session.classId) return null;
    const student = await store.findStudentInClass(session.classId, session.studentId);
    if (!student) return null;
    return { studentId: student.id, classId: student.classId };
  });
}

export async function getDeviceContext(): Promise<DeviceContext | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_DEVICE)?.value;
  if (!token) return null;
  return withStore(async (store) => {
    const device = await store.findDevice(hashToken(token));
    if (!device) return null;
    return { deviceId: device.id, classId: device.classId, className: device.className, tz: device.tz };
  });
}

export async function loadStudent(): Promise<Student | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_STUDENT)?.value;
  if (!token) return null;
  return withStore(async (store) => {
    const session = await sessionFrom(store, token, "student");
    if (!session?.studentId || !session.classId) return null;
    return store.findStudentInClass(session.classId, session.studentId);
  });
}

export async function getHomeContext(): Promise<{ student: Student | null; device: DeviceContext | null }> {
  const jar = await cookies();
  const studentToken = jar.get(COOKIE_STUDENT)?.value;
  const deviceToken = jar.get(COOKIE_DEVICE)?.value;
  if (!studentToken && !deviceToken) return { student: null, device: null };
  return withStore(async (store) => {
    let device: DeviceContext | null = null;
    if (deviceToken) {
      const found = await store.findDevice(hashToken(deviceToken));
      if (found) {
        device = { deviceId: found.id, classId: found.classId, className: found.className, tz: found.tz };
      }
    }
    let student: Student | null = null;
    if (studentToken) {
      const session = await sessionFrom(store, studentToken, "student");
      if (session?.studentId && session.classId) {
        student = await store.findStudentInClass(session.classId, session.studentId);
      }
    }
    return { student, device };
  });
}

export async function issueTeacherSession(store: Store, teacherId: string, classId: string | null) {
  const { token, hash } = newToken();
  const now = new Date();
  await store.createSession({
    id: randomUUID(),
    tokenHash: hash,
    kind: "teacher",
    teacherId,
    studentId: null,
    classId,
    expiresAt: new Date(now.getTime() + TEACHER_MAX_AGE * 1000).toISOString(),
    createdAt: now.toISOString(),
  });
  return token;
}

export async function issueStudentSession(store: Store, studentId: string, classId: string) {
  const { token, hash } = newToken();
  const now = new Date();
  await store.createSession({
    id: randomUUID(),
    tokenHash: hash,
    kind: "student",
    teacherId: null,
    studentId,
    classId,
    expiresAt: new Date(now.getTime() + STUDENT_SESSION_MS).toISOString(),
    createdAt: now.toISOString(),
  });
  return token;
}
