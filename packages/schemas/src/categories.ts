import { z } from 'zod';
import { Id, Instant } from './primitives';

/** Chave da paleta (PROPOSTA_PLANEJAMENTO §6) ou `#RRGGBB`. */
export const AreaColor = z.union([
  z.enum([
    'default',
    'gray',
    'brown',
    'orange',
    'yellow',
    'green',
    'blue',
    'purple',
    'pink',
    'red',
  ]),
  z.string().regex(/^#[0-9a-fA-F]{6}$/),
]);

/** Área (`category` no código). */
export const CategoryDto = z.object({
  id: Id,
  parentId: Id.nullable(),
  name: z.string(),
  color: z.string().nullable(),
  icon: z.string().nullable(),
  sortOrder: z.number().int(),
  archivedAt: Instant.nullable(),
});

const Name = z.string().trim().min(1).max(80);
const Icon = z.string().trim().min(1).max(40);

export const CreateCategory = z.object({
  id: Id,
  parentId: Id.nullable().optional(),
  name: Name,
  color: AreaColor.nullable().optional(),
  icon: Icon.nullable().optional(),
  sortOrder: z.number().int().optional(),
});

export const UpdateCategory = z
  .object({
    parentId: Id.nullable(),
    name: Name,
    color: AreaColor.nullable(),
    icon: Icon.nullable(),
    sortOrder: z.number().int(),
    archived: z.boolean(),
  })
  .partial()
  .strict();

export type CategoryDto = z.infer<typeof CategoryDto>;
export type CreateCategory = z.infer<typeof CreateCategory>;
export type UpdateCategory = z.infer<typeof UpdateCategory>;
