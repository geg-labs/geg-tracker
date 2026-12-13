export interface Env {
  DB: D1Database;
  BACKUPS: R2Bucket;
}

export interface AuthUser {
  id: string;
  name: string;
  timezone: string;
  dayStart: string;
}

export interface AppBindings {
  Bindings: Env;
  Variables: { user: AuthUser; sessionId: string };
}
