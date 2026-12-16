import { z } from 'zod';
import { Priority } from './primitives';

/**
 * Preferências do usuário (TAREFAS.md §6 e §9), guardadas em `users.preferences` (JSON).
 * Cada chave tem o padrão aprovado na tela e cai nele quando falta ou tem valor desconhecido
 * (`.catch`): uma preferência removida ou renomeada nunca quebra a leitura.
 */
const pref = <T extends [string, ...string[]]>(values: T, fallback: T[number]) =>
  z.enum(values).catch(fallback as never);

export const TaskColumn = z.enum(['area', 'goal', 'progress', 'estimate', 'plan', 'deadline']);

export const UserPreferences = z.object({
  // Aparência
  theme: pref(['dark', 'light'], 'dark'),
  animations: pref(['on', 'off'], 'on'),
  // Prioridade e status
  priorityDisplay: pref(['number', 'pill'], 'number'),
  statusDisplay: pref(['pill', 'compact'], 'pill'),
  compactStatusPosition: pref(['start', 'after_priority'], 'start'),
  doingColor: pref(['brand', 'amber', 'neutral'], 'brand'),
  doingHighlight: pref(['none', 'row'], 'none'),
  doneBackground: pref(['none', 'neutral', 'green'], 'none'),
  // Área e progresso
  areaIcon: pref(['outline', 'filled'], 'outline'),
  progressStyle: pref(['thin', 'tinted', 'segmented', 'wave'], 'thin'),
  progressNumber: pref(['none', 'percent', 'fraction'], 'none'),
  progressColor: pref(['area', 'neutral'], 'area'),
  // Colunas da tabela (computador); o nome da área em coluna é a coluna `area`
  visibleColumns: z.array(TaskColumn).catch(['progress']),
  columnHeaders: pref(['hidden', 'visible'], 'hidden'),
  // Criar tarefas
  addDesktop: pref(['end_row', 'toolbar'], 'end_row'),
  addMobile: pref(['fab', 'toolbar', 'end_row'], 'fab'),
  subtaskAtEnd: z.boolean().catch(false),
  // Abrir e selecionar (computador)
  detailDesktop: pref(['side_panel', 'dialog'], 'side_panel'),
  hoverCheckbox: z.boolean().catch(false),
  // Barra de controles (celular)
  mobileControls: pref(['top', 'bottom'], 'top'),
  mobileOptions: pref(['anchored', 'sheet'], 'anchored'),
  // Visualizações
  mainLevels: z.array(Priority).catch([0, 1]),
  mainDeadlineDays: z.number().int().min(0).max(365).catch(7),
  quickLimitMinutes: z
    .number()
    .int()
    .min(1)
    .max(24 * 60)
    .catch(15),
});

export type UserPreferences = z.infer<typeof UserPreferences>;
export type TaskColumn = z.infer<typeof TaskColumn>;

/** Lê o JSON guardado (ou nulo) e devolve as preferências completas, com os padrões. */
export function readPreferences(stored: unknown): UserPreferences {
  return UserPreferences.parse(stored != null && typeof stored === 'object' ? stored : {});
}
