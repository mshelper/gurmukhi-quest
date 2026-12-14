import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth-panel";
import { getTeacherContext } from "@/lib/auth";

export const metadata = { title: "Create a class" };

export default async function TeacherSignupPage() {
  if (await getTeacherContext()) redirect("/teacher");
  return <AuthPanel mode="signup" />;
}
