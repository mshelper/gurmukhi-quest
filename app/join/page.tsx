import { JoinFlow } from "@/components/join-flow";
import { SiteHeader } from "@/components/header";
import { getDeviceContext, loadStudent } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { withStore } from "@/lib/store";

export const metadata = { title: "Join your class" };

export default async function JoinPage() {
  const [device, student] = await Promise.all([getDeviceContext(), loadStudent()]);
  const roster = device ? await withStore((store) => store.listPublicStudents(device.classId)) : null;
  return (
    <div className="sky sheet-page">
      <SiteHeader studentName={student?.displayName} />
      <JoinFlow
        enrolled={Boolean(device)}
        className={device?.className ?? null}
        roster={roster}
        currentStudentId={student && device && student.classId === device.classId ? student.id : null}
        showPreviewCode={isDemoMode()}
      />
    </div>
  );
}
