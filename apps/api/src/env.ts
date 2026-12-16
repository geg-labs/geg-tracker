export interface Env {
  DB: D1Database;
}

export interface AuthUser {
  id: string;
  name: string;
  timezone: string;
  dayStart: string;
  weekStart: number;
}

export interface AppBindings {
  Bindings: Env;
  Variables: { user: AuthUser; sessionId: string };
}
