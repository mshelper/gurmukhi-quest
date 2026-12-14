import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth-panel";
import { getTeacherContext } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";

export const metadata = { title: "Teacher login" };

export default async function TeacherLoginPage() {
  if (await getTeacherContext()) redirect("/teacher");
  return <AuthPanel mode="login" demo={isDemoMode()} />;
}
