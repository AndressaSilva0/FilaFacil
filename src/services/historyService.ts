import { api } from './api';

export interface HistoryItem {
  id: string;
  code: string;
  patientName: string;
  cpf?: string;
  cartaoSus?: string;
  priority: string;
  priorityLabel: string;
  service: string;
  serviceLabel: string;
  status: string;
  createdAt: string;
  calledAt?: string;
  attendedAt?: string;
  finishedAt?: string;
  room?: string;
  professional?: string;
  cidCode?: string;
  notes?: string;
  waitTimeMinutes?: number;
  consultationDurationMinutes?: number;
}

export interface HistoryTimelineStep {
  stage: string;
  timestamp: string | null;
  description: string;
}

export interface HistoryDetailsResponse {
  ticket: HistoryItem;
  timeline: HistoryTimelineStep[];
  waitTimeMinutes?: number;
  consultationDurationMinutes?: number;
}

export interface HistoryQueryParams {
  status?: string;
  specialty?: string;
  room?: string;
  doctor?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

class HistoryService {
  public async list(params?: HistoryQueryParams): Promise<{ history: HistoryItem[]; total: number; totalPages: number }> {
    const data = await api.get<{ records?: any[]; history?: any[]; total: number; page: number; totalPages: number }>('/history', params);
    const rows = data.records || data.history || [];
    return {
      history: rows.map((h) => ({
        id: h.id,
        code: h.code,
        patientName: h.patientName || h.name || '',
        cpf: h.cpf,
        cartaoSus: h.cartaoSus,
        priority: h.priority || 'NORMAL',
        priorityLabel: h.priorityLabel || h.priority || 'Convencional',
        service: h.service || h.specialty || '',
        serviceLabel: h.serviceLabel || h.specialty || h.service || '',
        status: h.status,
        createdAt: h.createdAt,
        calledAt: h.calledAt,
        attendedAt: h.attendedAt,
        finishedAt: h.finishedAt,
        room: h.room,
        professional: h.professional || h.doctor,
        cidCode: h.cidCode || h.cid,
        notes: h.notes,
        waitTimeMinutes: typeof h.waitTimeMinutes === 'number'
          ? h.waitTimeMinutes
          : (h.calledAt && h.createdAt
            ? Math.round((new Date(h.calledAt).getTime() - new Date(h.createdAt).getTime()) / 60000)
            : (typeof h.waitTime === 'string' ? parseInt(h.waitTime, 10) || undefined : undefined)),
        consultationDurationMinutes: typeof h.consultationDurationMinutes === 'number'
          ? h.consultationDurationMinutes
          : (h.finishedAt && h.attendedAt
            ? Math.round((new Date(h.finishedAt).getTime() - new Date(h.attendedAt).getTime()) / 60000)
            : (typeof h.duration === 'string' ? parseInt(h.duration, 10) || undefined : undefined)),
      })),
      total: data.total || 0,
      totalPages: data.totalPages || 1,
    };
  }

  public async getById(id: string): Promise<HistoryDetailsResponse> {
    const raw = await api.get<any>(`/history/${id}`);
    const t = raw.ticket || raw;
    const timeline = (raw.timeline || []).map((step: any) => ({
      stage: step.stage || step.step || 'Registro',
      timestamp: step.timestamp || null,
      description: step.description || '',
    }));

    return {
      ticket: {
        id: t.id,
        code: t.code,
        patientName: t.patientName || t.name || '',
        cpf: t.cpf,
        cartaoSus: t.cartaoSus,
        priority: t.priority || 'NORMAL',
        priorityLabel: t.priorityLabel || t.priority || 'Convencional',
        service: t.service || '',
        serviceLabel: t.serviceLabel || t.service || '',
        status: t.status,
        createdAt: t.createdAt || raw.rawTimestamps?.createdAt || new Date().toISOString(),
        calledAt: t.calledAt || raw.rawTimestamps?.calledAt,
        attendedAt: t.attendedAt || raw.rawTimestamps?.attendedAt,
        finishedAt: t.finishedAt || raw.rawTimestamps?.finishedAt,
        room: t.room,
        professional: t.professional || t.doctor,
        cidCode: t.cidCode || t.cid,
        notes: t.notes,
        waitTimeMinutes: raw.waitTimeMinutes ?? t.waitTimeMinutes,
        consultationDurationMinutes: raw.consultationDurationMinutes ?? t.consultationTimeMinutes ?? t.consultationDurationMinutes,
      },
      timeline,
      waitTimeMinutes: raw.waitTimeMinutes ?? t.waitTimeMinutes,
      consultationDurationMinutes: raw.consultationDurationMinutes ?? t.consultationTimeMinutes ?? t.consultationDurationMinutes,
    };
  }

  public async exportHistory(format: 'csv' | 'xlsx' = 'csv', params?: HistoryQueryParams): Promise<void> {
    await api.download('/history/export', `historico_atendimentos_${new Date().toISOString().slice(0, 10)}.${format}`, {
      format,
      ...params,
    });
  }
}

export const historyService = new HistoryService();

