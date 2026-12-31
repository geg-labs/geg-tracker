import { z } from 'zod';
import { Priority } from './primitives';

/**
 * Preferências do usuário (TAREFAS.md §6 e §9), guardadas em `users.preferences` (JSON).
 * - `PreferencesPatch`: o que o cliente envia; estrito (valor ou chave desconhecida = erro).
 * - `readPreferences`: o que se lê do banco; cada chave cai no padrão quando falta ou é inválida,
 *   para uma preferência removida ou renomeada nunca quebrar a leitura.
 */
export const TaskColumn = z.enum(['area', 'goal', 'progress', 'estimate', 'plan', 'deadline']);

const shape = {
  // Aparência
  theme: z.enum(['dark', 'light']),
  /** Cor principal do app (Configurações gerais → Aparência). */
  accentColor: z.enum(['orange', 'terracotta', 'green', 'teal', 'blue', 'tokyo', 'purple', 'pink']),
  animations: z.enum(['on', 'off']),
  /** Ao trocar de tela na navegação: troca de cor suave ou a cobrinha que rasteja até o item novo. */
  navTransition: z.enum(['smooth', 'snake']),
  /** Destaque do item ativo na navegação: só a cor, ou cor e fundo (acessibilidade: não depende só da cor). */
  navHighlight: z.enum(['color', 'background']),
  /** A seção Pra mim, na aba Tempo livre. */
  leisure: z.enum(['off', 'on']),
  /** Como os objetivos do ano são ordenados. */
  yearGoalOrder: z.enum(['priority', 'manual']),
  monthGoalOrder: z.enum(['priority', 'manual']),
  // Prioridade e status
  priorityDisplay: z.enum(['number', 'pill']),
  statusDisplay: z.enum(['pill', 'compact']),
  compactStatusPosition: z.enum(['start', 'after_priority']),
  doingColor: z.enum(['brand', 'amber', 'neutral']),
  doingHighlight: z.enum(['none', 'row']),
  doneBackground: z.enum(['none', 'neutral', 'green']),
  // Área e progresso
  areaIcon: z.enum(['outline', 'filled']),
  progressStyle: z.enum(['thin', 'tinted', 'segmented', 'wave']),
  progressNumber: z.enum(['none', 'percent', 'fraction']),
  progressColor: z.enum(['area', 'neutral']),
  // Colunas da tabela (computador); o nome da área em coluna é a coluna `area`
  visibleColumns: z.array(TaskColumn).max(TaskColumn.options.length),
  columnHeaders: z.enum(['hidden', 'visible']),
  // Criar tarefas
  addDesktop: z.enum(['end_row', 'toolbar']),
  addMobile: z.enum(['fab', 'toolbar', 'end_row']),
  subtaskAtEnd: z.boolean(),
  // Abrir e selecionar (computador)
  detailDesktop: z.enum(['side_panel', 'dialog']),
  hoverCheckbox: z.boolean(),
  // Barra de controles (celular)
  mobileControls: z.enum(['top', 'bottom']),
  mobileOptions: z.enum(['anchored', 'sheet']),
  // Visualizações
  mainLevels: z.array(Priority).max(5),
  mainDeadlineDays: z.number().int().min(0).max(365),
  quickLimitMinutes: z
    .number()
    .int()
    .min(1)
    .max(24 * 60),
};

const Strict = z.object(shape);
export type UserPreferences = z.infer<typeof Strict>;

/** Padrões aprovados na tela Tarefas (1–8e). */
export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  accentColor: 'orange',
  animations: 'on',
  navTransition: 'smooth',
  navHighlight: 'color',
  leisure: 'off',
  yearGoalOrder: 'priority',
  monthGoalOrder: 'priority',
  priorityDisplay: 'number',
  statusDisplay: 'compact',
  compactStatusPosition: 'start',
  doingColor: 'brand',
  doingHighlight: 'none',
  doneBackground: 'none',
  areaIcon: 'outline',
  progressStyle: 'thin',
  progressNumber: 'none',
  progressColor: 'area',
  visibleColumns: ['progress'],
  columnHeaders: 'hidden',
  addDesktop: 'end_row',
  addMobile: 'fab',
  subtaskAtEnd: false,
  detailDesktop: 'side_panel',
  hoverCheckbox: false,
  mobileControls: 'top',
  mobileOptions: 'anchored',
  mainLevels: [0, 1],
  mainDeadlineDays: 7,
  quickLimitMinutes: 15,
};

/** Preferências completas (resposta da API). */
export const UserPreferences = Strict;

/** Alteração parcial enviada pelo cliente. */
export const PreferencesPatch = Strict.partial().strict();
export type PreferencesPatch = z.infer<typeof PreferencesPatch>;
export type TaskColumn = z.infer<typeof TaskColumn>;

/** Lê o JSON guardado (ou nulo) e devolve as preferências completas, chave a chave, com os padrões. */
export function readPreferences(stored: unknown): UserPreferences {
  const src =
    stored != null && typeof stored === 'object' ? (stored as Record<string, unknown>) : {};
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(shape) as (keyof UserPreferences)[]) {
    const r = shape[key].safeParse(src[key]);
    out[key] = r.success ? r.data : DEFAULT_PREFERENCES[key];
  }
  return out as UserPreferences;
}
