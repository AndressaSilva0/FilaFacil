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

export interface AnalyticalReportResponse {
  period: string;
  total: number;
  attended: number;
  waiting: number;
  absent: number;
  averageWaitMinutes: number;
  absenteeismRate: string;
  bySpecialty: { specialty: string; count: number; percentage: string }[];
  hourlyFlow: { hour: string; count: number }[];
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

  public async getReports(period: 'today' | 'week' | 'month' = 'today'): Promise<AnalyticalReportResponse> {
    const raw = await api.get<any>('/stats/reports', { period });
    const attended = raw.attended ?? raw.totalAttended ?? 0;
    const absent = raw.absent ?? raw.totalAbsent ?? 0;
    const waiting = raw.waiting ?? raw.totalWaiting ?? 0;
    const total = raw.total ?? (attended + absent + waiting);
    const hourly = raw.hourlyFlow || raw.hourlyDistribution || [];
    const bySpecialty = (raw.bySpecialty || []).map((s: any) => ({
      specialty: s.specialty,
      count: s.count || 0,
      percentage: String(s.percentage ?? 0),
    }));

    return {
      period: raw.period || period,
      total,
      attended,
      waiting,
      absent,
      averageWaitMinutes: raw.averageWaitMinutes ?? 0,
      absenteeismRate: `${raw.absenteeismRate ?? 0}%`,
      bySpecialty,
      hourlyFlow: hourly.map((h: any) => ({
        hour: String(h.hour || '').replace(':00', 'h'),
        count: h.count || 0,
      })),
    };
  }

  public async exportPdf(): Promise<void> {
    await api.download('/stats/export', `relatorio_analitico_ubs_${new Date().toISOString().slice(0, 10)}.pdf`, {
      format: 'pdf',
    });
  }
}

export const statsService = new StatsService();

