import { api } from './api';
import type { Ticket, PriorityLevel, ServiceType } from '../types';

export interface ThermalReceiptData {
  code: string;
  patientName: string;
  priorityLabel: string;
  serviceLabel: string;
  dateFormatted: string;
  timeFormatted: string;
  qrPayload: string;
  qrSvg: string;
  textReceipt: string;
}

export interface CreateTicketResponse {
  message: string;
  ticket: Ticket;
  receipt?: ThermalReceiptData;
}

export interface TicketFilters {
  status?: string;
  specialty?: string;
  room?: string;
  doctor?: string;
  priority?: string;
  date?: string;
  search?: string;
  page?: number;
  limit?: number;
}

class TicketService {
  public async getTickets(filters?: TicketFilters): Promise<{ tickets: Ticket[]; total: number; totalPages: number }> {
    const data = await api.get<{ tickets: any[]; total: number; page: number; totalPages: number }>('/tickets', filters);
    return {
      tickets: (data.tickets || []).map(this.mapTicket),
      total: data.total || 0,
      totalPages: data.totalPages || 1,
    };
  }

  public async getWaitingQueue(): Promise<Ticket[]> {
    const data = await api.get<any[]>('/tickets/waiting');
    return (data || []).map(this.mapTicket);
  }

  public async createTicket(data: {
    patientId?: string;
    patientName: string;
    cpf?: string;
    cartaoSus?: string;
    birthDate?: string;
    age?: number;
    phone?: string;
    priority: PriorityLevel | string;
    specialCondition?: string;
    service: ServiceType | string;
    notes?: string;
    roomId?: string;
    room?: string;
    selectedDate?: string;
    selectedTime?: string;
    isScheduled?: boolean;
    toleranceMinutes?: number;
  }): Promise<CreateTicketResponse> {
    const response = await api.post<{ message: string; ticket: any; receipt?: ThermalReceiptData }>('/tickets', data);
    return {
      message: response.message,
      ticket: this.mapTicket(response.ticket),
      receipt: response.receipt,
    };
  }

  public async callNext(roomId?: string, professionalName?: string): Promise<Ticket | null> {
    try {
      const response = await api.post<{ message: string; ticket: any }>('/tickets/call-next', {
        roomId,
        professionalName,
      });
      return response.ticket ? this.mapTicket(response.ticket) : null;
    } catch (err: any) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  public async callTicket(ticketId: string, roomIdOrName?: string, professionalName?: string): Promise<Ticket> {
    const isUuid = roomIdOrName && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roomIdOrName);
    const payload: Record<string, any> = {
      professionalName,
    };
    if (isUuid) {
      payload.roomId = roomIdOrName;
    } else if (roomIdOrName) {
      payload.roomId = roomIdOrName;
      payload.roomName = roomIdOrName;
    }

    const response = await api.post<{ message: string; ticket: any }>(`/tickets/${ticketId}/call`, payload);
    return this.mapTicket(response.ticket);
  }

  public async recall(ticketId: string): Promise<Ticket> {
    const response = await api.post<{ message: string; ticket: any }>(`/tickets/${ticketId}/recall`);
    return this.mapTicket(response.ticket);
  }

  public async startAttendance(ticketId: string): Promise<Ticket> {
    const response = await api.post<{ message: string; ticket: any }>(`/tickets/${ticketId}/start`);
    return this.mapTicket(response.ticket);
  }

  public async finishAttendance(ticketId: string, data?: { notes?: string; cidCode?: string }): Promise<Ticket> {
    const response = await api.post<{ message: string; ticket: any }>(`/tickets/${ticketId}/finish`, data);
    return this.mapTicket(response.ticket);
  }

  public async markAbsent(ticketId: string): Promise<Ticket> {
    const response = await api.post<{ message: string; ticket: any }>(`/tickets/${ticketId}/absent`);
    return this.mapTicket(response.ticket);
  }

  public async confirmArrival(ticketId: string): Promise<Ticket> {
    const response = await api.post<{ message: string; ticket: any }>(`/tickets/${ticketId}/confirm-arrival`);
    return this.mapTicket(response.ticket);
  }

  public async exportQueue(format: 'csv' | 'xlsx' = 'csv', filters?: TicketFilters): Promise<void> {
    await api.download('/tickets/export', `fila_atendimento_${new Date().toISOString().slice(0, 10)}.${format}`, {
      format,
      ...filters,
    });
  }

  private mapTicket(t: any): Ticket {
    const rawBirth = t.birthDate || t.patient?.birthDate || undefined;
    let computedAge: number | undefined = typeof t.age === 'number' ? t.age : undefined;
    if (computedAge === undefined && rawBirth) {
      const b = new Date(rawBirth);
      if (!isNaN(b.getTime())) {
        const now = new Date();
        let a = now.getUTCFullYear() - b.getUTCFullYear();
        const mDiff = now.getUTCMonth() - b.getUTCMonth();
        if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < b.getUTCDate())) {
          a--;
        }
        if (a >= 0 && a <= 130) computedAge = a;
      }
    }

    return {
      id: t.id,
      code: t.code,
      patientId: t.patientId,
      patientName: t.patientName,
      cpf: t.cpf || t.patient?.cpf,
      cartaoSus: t.cartaoSus || t.patient?.susCard,
      birthDate: rawBirth,
      phone: t.phone || t.patient?.phone,
      age: computedAge,
      priority: t.priority as PriorityLevel,
      priorityWeight: typeof t.priorityWeight === 'number' ? t.priorityWeight : undefined,
      priorityLabel: t.priorityLabel,
      service: t.service as ServiceType,
      serviceLabel: t.serviceLabel,
      status: t.status,
      createdAt: t.createdAt,
      scheduledAt: t.scheduledAt || undefined,
      isScheduled: Boolean(t.isScheduled),
      toleranceMinutes: typeof t.toleranceMinutes === 'number' ? t.toleranceMinutes : undefined,
      arrivalConfirmedAt: t.arrivalConfirmedAt || undefined,
      calledAt: t.calledAt || undefined,
      attendedAt: t.attendedAt || undefined,
      finishedAt: t.finishedAt || undefined,
      room: t.room || (t.roomRel ? t.roomRel.name : undefined),
      roomLabel: t.roomRel?.label || undefined,
      professional: t.professional || undefined,
    };
  }
}

export const ticketService = new TicketService();

