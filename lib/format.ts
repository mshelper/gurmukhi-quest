export function todayInTz(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  }
}

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function ago(iso: string | null, now = new Date()): string {
  if (!iso) return "Not yet";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "Not yet";
  const seconds = (now.getTime() - then) / 1000;
  if (seconds < 60) return "Just now";
  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  }
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }
  const days = Math.floor(seconds / 86400);
  if (days === 1) return "Yesterday";
  if (days < 14) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function weekOf(now: Date, timeZone: string): { label: string; daysLeft: number; startIso: string } {
  const today = todayInTz(timeZone, now);
  const utc = new Date(`${today}T00:00:00Z`);
  const weekday = utc.getUTCDay();
  const mondayOffset = (weekday + 6) % 7;
  const monday = new Date(utc);
  monday.setUTCDate(utc.getUTCDate() - mondayOffset);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const daysLeft = Math.max(0, Math.round((sunday.getTime() - utc.getTime()) / 86400000));
  const label = monday.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return { label, daysLeft, startIso: monday.toISOString() };
}

export function browserTz(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
