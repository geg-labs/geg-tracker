import { z } from 'zod';
import { Day } from './primitives';

/** Evento de dia inteiro da agenda. `end` é o último dia, incluído. */
export const CalendarEvent = z.object({
  id: z.string(),
  title: z.string(),
  start: Day,
  end: Day,
});
export type CalendarEvent = z.infer<typeof CalendarEvent>;

/**
 * Ligação com o Google Agenda (ADR 30). `available`: o servidor tem o cliente do Google configurado. `expired`: o Google
 * deixou de aceitar a autorização, e é preciso conectar de novo. `source`: de onde vêm os eventos — da conta do Google, lida
 * pelo servidor, ou da agenda do celular, mandada pelo app Android (ADR 31).
 */
export interface CalendarState {
  available: boolean;
  connected: boolean;
  expired: boolean;
  source: 'google' | 'device' | null;
  events: CalendarEvent[];
}

/** Uma agenda da conta do Google e se os eventos dela aparecem no app. */
export interface CalendarChoice {
  id: string;
  name: string;
  chosen: boolean;
}

/** De onde se conecta: o Google devolve a pessoa ao site ou ao app Android. */
export const CalendarConnect = z.object({ client: z.enum(['web', 'app']) });
/** O que o Google devolveu. Só vale para a sessão que pediu. */
export const CalendarFinish = z.object({
  code: z.string().min(1).max(2048),
  state: z.string().min(1).max(2048),
});
export const CalendarChoose = z.object({ ids: z.array(z.string().min(1).max(1024)).max(20) });
/** Os eventos da agenda do celular. Sem `connect`, só atualiza uma ligação que já é do celular. */
export const CalendarDevice = z.object({
  connect: z.boolean(),
  events: z
    .array(CalendarEvent.extend({ id: z.string().max(200), title: z.string().max(500) }))
    .max(2000),
});
