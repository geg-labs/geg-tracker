import { z } from 'zod';
import { Day, Id } from './primitives';

/**
 * Um toque num widget do Android. `day` é o dia que o widget mostrava: se já virou, nada é gravado e o widget
 * só se atualiza. `add` leva o id do registro, para o mesmo toque nunca somar duas vezes.
 */
export const WidgetTap = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('task'),
    day: Day,
    id: Id,
    /** A tarefa repete: marca a vez de hoje. */
    repeats: z.boolean(),
    done: z.boolean(),
  }),
  z.object({
    type: z.literal('add'),
    day: Day,
    id: Id,
    entryId: Id,
    amount: z.number().finite().positive(),
  }),
  z.object({ type: z.literal('clear'), day: Day, id: Id }),
]);
export type WidgetTap = z.infer<typeof WidgetTap>;
