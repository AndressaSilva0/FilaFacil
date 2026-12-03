import { api } from './api';
import type { QueueStats, PriorityLevel } from '../types';

export interface DashboardStatsResponse {
  totalWaiting: number;
  byPriority: Record<PriorityLevel, number>;
  averageWaitMinutes: number;
  totalAttendedToday: number;
  totalAbsentToday: number;
  inAttendance: number;
  targetMet: boolean;
}

export interface ReportFilterQuery {
  period?: 'today' | 'week' | 'month' | 'custom';
  startDate?: string;
  endDate?: string;
  specialty?: string;
  room?: string;
}

export interface AnalyticalReportResponse {
  period: string;
  periodLabel: string;
  total: number;
  attended: number;
  waiting: number;
  absent: number;
  averageWaitMinutes: number;
  averageConsultationMinutes: number;
  absenteeismRate: string;
  bySpecialty: { specialty: string; count: number; percentage: string }[];
  byPriority: { priority: string; label: string; count: number; percentage: string }[];
  byRoom: { room: string; professional: string; count: number; avgWaitMinutes: number }[];
  hourlyFlow: { hour: string; count: number }[];
  attendances: {
    id: string;
    code: string;
    patientName: string;
    cpf: string;
    cartaoSus: string;
    priorityLabel: string;
    serviceLabel: string;
    room: string;
    professional: string;
    waitTimeMinutes: number | null;
    consultationTimeMinutes: number | null;
    status: string;
    cid?: string | null;
    dateFormatted: string;
  }[];
}

class StatsService {
  public async getDashboard(): Promise<QueueStats> {
    const data = await api.get<DashboardStatsResponse>('/stats/dashboard');
    return {
      totalWaiting: data.totalWaiting,
      totalAttendedToday: data.totalAttendedToday,
      totalAbsent: data.totalAbsentToday,
      totalInConsultation: data.inAttendance,
      averageWaitMinutes: data.averageWaitMinutes,
      byPriority: data.byPriority,
      punctualityPercent: data.targetMet ? 94 : 78,
    };
  }

  public async getReports(
    periodOrParams: 'today' | 'week' | 'month' | 'custom' | ReportFilterQuery = 'today'
  ): Promise<AnalyticalReportResponse> {
    const params: ReportFilterQuery =
      typeof periodOrParams === 'string'
        ? { period: periodOrParams }
        : periodOrParams;

    const raw = await api.get<any>('/stats/reports', params);
    const attended = raw.attended ?? raw.totalAttended ?? 0;
    const absent = raw.absent ?? raw.totalAbsent ?? 0;
    const waiting = raw.waiting ?? raw.totalWaiting ?? 0;
    const total = raw.total ?? (attended + absent + waiting);
    const hourly = raw.hourlyFlow || raw.hourlyDistribution || [];

    return {
      period: raw.period || params.period || 'today',
      periodLabel: raw.periodLabel || 'Período selecionado',
      total,
      attended,
      waiting,
      absent,
      averageWaitMinutes: raw.averageWaitMinutes ?? 0,
      averageConsultationMinutes: raw.averageConsultationMinutes ?? 0,
      absenteeismRate: `${raw.absenteeismRate ?? 0}%`,
      bySpecialty: (raw.bySpecialty || []).map((s: any) => ({
        specialty: s.specialty,
        count: s.count || 0,
        percentage: String(s.percentage ?? 0),
      })),
      byPriority: (raw.byPriority || []).map((p: any) => ({
        priority: p.priority,
        label: p.label,
        count: p.count || 0,
        percentage: String(p.percentage ?? 0),
      })),
      byRoom: raw.byRoom || [],
      hourlyFlow: hourly.map((h: any) => ({
        hour: String(h.hour || '').replace(':00', 'h'),
        count: h.count || 0,
      })),
      attendances: raw.attendances || [],
    };
  }

  public async exportReport(
    format: 'pdf' | 'csv',
    params: ReportFilterQuery = { period: 'today' }
  ): Promise<void> {
    const dateStamp = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
    }).format(new Date());
    await api.download(
      '/stats/export',
      `relatorio_filafacil_ubs_${dateStamp}.${format}`,
      {
        format,
        ...params,
      }
    );
  }

  public async exportPdf(params: ReportFilterQuery = { period: 'today' }): Promise<void> {
    return this.exportReport('pdf', params);
  }
}

export const statsService = new StatsService();
