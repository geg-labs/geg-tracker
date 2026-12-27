export interface Env {
  DB: D1Database;
  /** Cliente OAuth do Google Agenda, em segredos do Worker. Sem eles, a ligação não aparece no app. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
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
