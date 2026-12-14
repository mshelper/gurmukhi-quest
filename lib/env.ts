export function readEnv(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

export function databaseUrl(): string | undefined {
  return readEnv("DATABASE_URL");
}

export function authSecret(): string | undefined {
  return readEnv("AUTH_SECRET");
}

export function isDemoMode(): boolean {
  return !databaseUrl();
}
