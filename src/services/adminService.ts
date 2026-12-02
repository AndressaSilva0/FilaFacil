import { api } from './api';

export interface AdminProfessional {
  id: string;
  name: string;
  email: string;
  cpf: string;
  role: string;
  unit?: string | null;
  phone?: string | null;
  registrationNumber?: string | null;
  hasLoginAccess: boolean;
  createdAt: string;
  assignedRooms?: {
    id: string;
    name: string;
    label?: string | null;
    defaultService?: string;
  }[];
}

export interface ProfessionalPayload {
  name: string;
  role?: string;
  unit?: string;
  phone?: string;
  registrationNumber?: string;
  cpf?: string;
  email?: string;
  password?: string;
}

class AdminService {
  public async listProfessionals(): Promise<AdminProfessional[]> {
    return api.get<AdminProfessional[]>('/admin/professionals');
  }

  public async createProfessional(payload: ProfessionalPayload): Promise<AdminProfessional> {
    const res = await api.post<{ message: string; professional: AdminProfessional }>(
      '/admin/professionals',
      payload
    );
    return res.professional;
  }

  public async updateProfessional(
    id: string,
    payload: Partial<ProfessionalPayload>
  ): Promise<AdminProfessional> {
    const res = await api.put<{ message: string; professional: AdminProfessional }>(
      `/admin/professionals/${id}`,
      payload
    );
    return res.professional;
  }

  public async deleteProfessional(id: string): Promise<void> {
    await api.delete(`/admin/professionals/${id}`);
  }
}

export const adminService = new AdminService();

