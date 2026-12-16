import { z } from 'zod';
import { DayStart, Id, WeekStart } from './primitives';
import { UserPreferences } from './preferences';

export const LoginRequest = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(256),
  /** `cookie` para o web; `token` para o app Android (Bearer). */
  mode: z.enum(['cookie', 'token']).default('cookie'),
});

export const LoginResponse = z.object({
  user: z.object({ id: Id, name: z.string() }),
  /** Presente apenas no modo `token`. */
  token: z.string().optional(),
  expiresAt: z.number().int(),
});

export const MeResponse = z.object({
  id: Id,
  name: z.string(),
  timezone: z.string(),
  dayStart: DayStart,
  weekStart: WeekStart,
  preferences: UserPreferences,
});

export type LoginRequest = z.infer<typeof LoginRequest>;
export type LoginResponse = z.infer<typeof LoginResponse>;
export type MeResponse = z.infer<typeof MeResponse>;
