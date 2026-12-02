import { api } from './api';
import type { Room } from '../types';

function mapRoom(r: any): Room {
  return {
    id: r.id,
    name: r.name,
    label: r.label || r.name,
    defaultService: r.defaultService,
    assignedProfessional: r.assignedProfessional || undefined,
    assignedUserId: r.assignedUserId || r.assignedUser?.id || undefined,
  };
}

class RoomService {
  public async list(): Promise<Room[]> {
    const response = await api.get<any[] | { rooms: any[] }>('/rooms');
    const list = Array.isArray(response) ? response : (response?.rooms || []);
    return list.map(mapRoom);
  }

  public async create(payload: {
    name: string;
    label?: string;
    defaultService?: string;
    assignedProfessional?: string | null;
    assignedUserId?: string | null;
  }): Promise<Room> {
    const response = await api.post<{ message: string; room: any }>('/rooms', payload);
    return mapRoom(response.room);
  }

  public async update(
    id: string,
    payload: {
      name?: string;
      label?: string;
      defaultService?: string;
      assignedProfessional?: string | null;
      assignedUserId?: string | null;
    }
  ): Promise<Room> {
    const response = await api.put<{ message: string; room: any }>(`/rooms/${id}`, payload);
    return mapRoom(response.room);
  }

  public async remove(id: string): Promise<void> {
    await api.delete(`/rooms/${id}`);
  }

  public async assign(
    roomId: string,
    professionalName?: string | null,
    userId?: string | null
  ): Promise<Room> {
    const response = await api.post<{ message: string; room: any }>(`/rooms/${roomId}/assign`, {
      professionalName: professionalName ?? null,
      userId: userId ?? null,
    });
    return mapRoom(response.room);
  }
}

export const roomService = new RoomService();

