import type { Ticket } from '../types';

/** Formata duração em minutos para min (<60), Xh Ymin (<24h) ou Xd Yh (>=24h). */
export function formatDuration(totalMinutes: number | null | undefined): string {
  if (totalMinutes === null || totalMinutes === undefined || isNaN(totalMinutes)) {
    return '—';
  }
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 60) {
    return `${mins} min`;
  }

  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) {
    return remMins > 0 ? `${hours}h ${String(remMins).padStart(2, '0')}min` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

/** Calcula minutos decorridos desde um timestamp ISO e retorna duração formatada. */
export function formatElapsedFrom(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const elapsedMinutes = Math.max(1, Math.round((Date.now() - new Date(isoDate).getTime()) / 60000));
  return formatDuration(elapsedMinutes);
}

const QUEUE_STATUS_LABELS: Record<string, string> = {
  AGUARDANDO: 'Aguardando',
  CHAMANDO: 'Chamando',
  CHAMADO: 'Chamado',
  TRIAGEM: 'Triagem',
  EM_ATENDIMENTO: 'Em Atendimento',
  FINALIZADO: 'Atendido',
  AUSENTE: 'Ausente',
  CANCELADO: 'Cancelado',
};

/** Converte status enum (ex: EM_ATENDIMENTO) em texto amigável sem underscores. */
export function formatQueueStatus(status?: string | null): string {
  if (!status) return 'Aguardando';
  const key = status.toUpperCase();
  return QUEUE_STATUS_LABELS[key] || status.replace(/_/g, ' ');
}

const STATUS_SORT_ORDER: Record<string, number> = {
  AGUARDANDO: 0,
  CHAMANDO: 1,
  EM_ATENDIMENTO: 2,
  TRIAGEM: 3,
  FINALIZADO: 4,
  AUSENTE: 5,
  CANCELADO: 6,
};

function getPriorityWeight(priority?: string, priorityWeight?: number, priorityLabel?: string): number {
  if (typeof priorityWeight === 'number' && !isNaN(priorityWeight)) return priorityWeight;
  const p = (priority || '').toUpperCase();
  const l = (priorityLabel || '').toUpperCase();
  if (p.includes('URG')) return 4;
  if (l.includes('80')) return 3;
  if (p.includes('PREF')) return 2;
  return 1;
}

/** Ordena tickets: AGUARDANDO primeiro por prioridade legal decrescente (4>3>2>1) e chegada (FIFO). */
export function sortTicketsByLegalPriority(items: Ticket[]): Ticket[] {
  return [...items].sort((a, b) => {
    const statusDiff = (STATUS_SORT_ORDER[a.status] ?? 9) - (STATUS_SORT_ORDER[b.status] ?? 9);
    if (statusDiff !== 0) return statusDiff;

    const weightDiff =
      getPriorityWeight(b.priority, b.priorityWeight, b.priorityLabel) -
      getPriorityWeight(a.priority, a.priorityWeight, a.priorityLabel);
    if (weightDiff !== 0) return weightDiff;

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

/** Rótulo enxuto de prioridade/classificação para pills visuais em tabela e cards sem quebra de linha. */
export function formatCompactPriorityLabel(priority?: string | null, priorityLabel?: string | null): string {
  const raw = (priorityLabel || priority || '').trim();
  const upper = raw.toUpperCase();
  if (upper.includes('URG')) return 'Urgência';
  if (upper.includes('80')) return 'Idoso 80+';
  if (upper.includes('60')) return 'Idoso 60+';
  if (upper.includes('GESTANTE')) return 'Gestante';
  if (upper.includes('PCD') || upper.includes('DEFICIENTE')) return 'PCD';
  if (upper.includes('LACTANTE')) return 'Lactante';
  if (upper.includes('PREF')) return 'Prioritário';
  if (upper.includes('CONVENCIONAL') || upper.includes('NORMAL')) return 'Convencional';
  return raw || 'Convencional';
}

