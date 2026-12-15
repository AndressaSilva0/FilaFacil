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

