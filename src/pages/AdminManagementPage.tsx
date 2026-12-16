import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Building2,
  UserPlus,
  Plus,
  Pencil,
  Trash2,
  X,
  Stethoscope,
  Users,
  Link2,
  KeyRound,
} from 'lucide-react';
import type { InternalScreen } from '../components/AppLayout';
import type { UserProfile } from './ProfilePage';
import { roomService } from '../services/roomService';
import { adminService, type AdminProfessional } from '../services/adminService';
import type { Room } from '../types';
import { UBS_UNITS } from '../utils/units';
import { formatCpfMask, formatPhoneMask } from '../utils/masks';
import { isValidCPF } from '../utils/validators';
import { useToast } from '../context/ToastContext';

interface AdminManagementPageProps {
  userProfile: UserProfile;
  onNavigate: (screen: InternalScreen) => void;
}

const ROLE_OPTIONS = [
  { value: 'MEDICO', label: 'Médico(a)' },
  { value: 'ENFERMEIRO', label: 'Enfermeiro(a)' },
  { value: 'TEC_ENFERMAGEM', label: 'Técnico(a) de Enfermagem' },
  { value: 'DENTISTA', label: 'Cirurgião-Dentista' },
  { value: 'RECEPCIONISTA', label: 'Recepcionista / Acolhimento' },
  { value: 'ACS', label: 'Agente Comunitário de Saúde (ACS)' },
  { value: 'COORDENADOR', label: 'Coordenador(a) de UBS' },
  { value: 'ADMIN', label: 'Administrador (ADMIN)' },
];

const SERVICE_OPTIONS = [
  { value: 'CLINICO_GERAL', label: 'Clínico Geral' },
  { value: 'PEDIATRIA', label: 'Pediatria' },
  { value: 'GINECOLOGIA', label: 'Ginecologia' },
  { value: 'ODONTOLOGIA', label: 'Odontologia' },
  { value: 'ENFERMAGEM', label: 'Enfermagem' },
  { value: 'TRIAGEM', label: 'Triagem' },
  { value: 'VACINACAO', label: 'Vacinação' },
  { value: 'CURATIVO', label: 'Curativo' },
  { value: 'FARMACIA', label: 'Farmácia' },
  { value: 'CONSULTA_MEDICA', label: 'Consulta Médica' },
];

function formatRoleLabel(role: string) {
  return ROLE_OPTIONS.find((r) => r.value === role)?.label || role;
}

function formatServiceLabel(service: string) {
  return SERVICE_OPTIONS.find((s) => s.value === service)?.label || service;
}

export const AdminManagementPage: React.FC<AdminManagementPageProps> = ({
  userProfile,
  onNavigate,
}) => {
  const isAdmin = userProfile.role?.toUpperCase() === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'rooms' | 'professionals'>('rooms');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [professionals, setProfessionals] = useState<AdminProfessional[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast, toast, confirmAction } = useToast();

  // Modal de Sala
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomName, setRoomName] = useState('');
  const [roomLabel, setRoomLabel] = useState('');
  const [roomServiceType, setRoomServiceType] = useState('CLINICO_GERAL');
  const [roomAssignMode, setRoomAssignMode] = useState<'select' | 'custom'>('select');
  const [roomAssignedUserId, setRoomAssignedUserId] = useState('');
  const [roomCustomProfName, setRoomCustomProfName] = useState('');
  const [isSavingRoom, setIsSavingRoom] = useState(false);

  // Modal de Profissional
  const [isProfModalOpen, setIsProfModalOpen] = useState(false);
  const [editingProf, setEditingProf] = useState<AdminProfessional | null>(null);
  const [profName, setProfName] = useState('');
  const [profRole, setProfRole] = useState('MEDICO');
  const [profReg, setProfReg] = useState('');
  const [profUnit, setProfUnit] = useState<string>(UBS_UNITS[0]);
  const [profPhone, setProfPhone] = useState('');
  const [createLoginCredentials, setCreateLoginCredentials] = useState(false);
  const [profCpf, setProfCpf] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [profPassword, setProfPassword] = useState('');
  const [isSavingProf, setIsSavingProf] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    try {
      const [roomList, profList] = await Promise.all([
        roomService.list(),
        adminService.listProfessionals(),
      ]);
      setRooms(roomList);
      setProfessionals(profList);
    } catch (err: any) {
      showToast(err.message || 'Erro ao carregar dados administrativos.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      onNavigate('dashboard');
      return;
    }
    loadData();
  }, [isAdmin, loadData, onNavigate]);

  if (!isAdmin) {
    return null;
  }

  // Vincular profissional rapidamente diretamente na linha da sala
  const handleQuickAssignRoom = async (room: Room, selectedUserId: string) => {
    try {
      if (!selectedUserId) {
        await roomService.assign(room.id, null, null);
        showToast(`Profissional desvinculado de "${room.name}".`);
      } else {
        const prof = professionals.find((p) => p.id === selectedUserId);
        if (!prof) return;
        await roomService.assign(room.id, prof.name, prof.id);
        showToast(`${prof.name} vinculado(a) à sala "${room.name}"!`);
      }
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Erro ao vincular profissional.', 'error');
    }
  };

  // Abrir Modal de Sala
  const openRoomModal = (room?: Room, forceCustomMode = false) => {
    if (room) {
      setEditingRoom(room);
      setRoomName(room.name);
      setRoomLabel(room.label || '');
      setRoomServiceType(room.defaultService || 'CLINICO_GERAL');
      if (forceCustomMode || (!room.assignedUserId && room.assignedProfessional)) {
        setRoomAssignMode('custom');
        setRoomAssignedUserId('');
        setRoomCustomProfName(room.assignedProfessional || '');
      } else {
        setRoomAssignMode('select');
        setRoomAssignedUserId(room.assignedUserId || '');
        setRoomCustomProfName('');
      }
    } else {
      setEditingRoom(null);
      setRoomName('');
      setRoomLabel('');
      setRoomServiceType('CLINICO_GERAL');
      setRoomAssignMode(forceCustomMode ? 'custom' : 'select');
      setRoomAssignedUserId('');
      setRoomCustomProfName('');
    }
    setIsRoomModalOpen(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    setIsSavingRoom(true);
    try {
      const selectedProf = professionals.find((p) => p.id === roomAssignedUserId);
      const isCustom = roomAssignMode === 'custom';
      const payload = {
        name: roomName.trim(),
        label: roomLabel.trim() || roomName.trim(),
        defaultService: roomServiceType,
        assignedUserId: isCustom ? null : roomAssignedUserId || null,
        assignedProfessional: isCustom
          ? roomCustomProfName.trim() || null
          : selectedProf
          ? selectedProf.name
          : null,
      };

      if (editingRoom) {
        await roomService.update(editingRoom.id, payload);
        showToast(`Sala "${payload.name}" atualizada com sucesso!`);
      } else {
        await roomService.create(payload);
        showToast(`Sala "${payload.name}" cadastrada com sucesso!`);
      }
      setIsRoomModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Erro ao salvar sala.', 'error');
    } finally {
      setIsSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    const confirmed = await confirmAction({
      title: 'Excluir sala',
      message: `Deseja realmente excluir a sala "${room.name}"?`,
      confirmLabel: 'Excluir Sala',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await roomService.remove(room.id);
      toast.orange(`Sala "${room.name}" removida.`);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Erro ao remover sala.', 'error');
    }
  };

  // Abrir Modal de Profissional
  const openProfModal = (prof?: AdminProfessional) => {
    if (prof) {
      setEditingProf(prof);
      setProfName(prof.name);
      setProfRole(prof.role || 'MEDICO');
      setProfReg(prof.registrationNumber || '');
      setProfUnit(prof.unit || UBS_UNITS[0]);
      setProfPhone(formatPhoneMask(prof.phone || ''));
      setCreateLoginCredentials(prof.hasLoginAccess);
      setProfCpf(prof.hasLoginAccess ? formatCpfMask(prof.cpf) : '');
      setProfEmail(prof.hasLoginAccess ? prof.email : '');
      setProfPassword('');
    } else {
      setEditingProf(null);
      setProfName('');
      setProfRole('MEDICO');
      setProfReg('');
      setProfUnit(UBS_UNITS[0]);
      setProfPhone('');
      setCreateLoginCredentials(false);
      setProfCpf('');
      setProfEmail('');
      setProfPassword('');
    }
    setIsProfModalOpen(true);
  };

  const handleSaveProf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profName.trim()) return;
    setIsSavingProf(true);
    try {
      const payload: any = {
        name: profName.trim(),
        role: profRole,
        registrationNumber: profReg.trim(),
        unit: profUnit,
        phone: profPhone.trim(),
      };

      if (createLoginCredentials) {
        if (profCpf.trim()) {
          if (!isValidCPF(profCpf)) {
            showToast('CPF inválido. Verifique os 11 dígitos informados.', 'error');
            setIsSavingProf(false);
            return;
          }
          payload.cpf = profCpf.trim();
        }
        if (profEmail.trim()) payload.email = profEmail.trim();
        if (profPassword.trim()) payload.password = profPassword.trim();
      }

      if (editingProf) {
        await adminService.updateProfessional(editingProf.id, payload);
        showToast(`Dados de "${payload.name}" atualizados!`);
      } else {
        await adminService.createProfessional(payload);
        showToast(`Profissional "${payload.name}" cadastrado com sucesso!`);
      }
      setIsProfModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Erro ao salvar profissional.', 'error');
    } finally {
      setIsSavingProf(false);
    }
  };

  const handleDeleteProf = async (prof: AdminProfessional) => {
    const confirmed = await confirmAction({
      title: 'Remover profissional',
      message: `Deseja realmente remover "${prof.name}" da equipe da UBS?`,
      confirmLabel: 'Remover',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await adminService.deleteProfessional(prof.id);
      toast.orange(`Profissional "${prof.name}" removido.`);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Erro ao remover profissional.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* Cabeçalho Administrativo */}
      <div className="page-header-row">
        <div className="page-header-left">
          <div className="page-breadcrumb" style={{ color: '#0369a1' }}>
            <ShieldCheck size={14} />
            ÁREA RESTRITA DO ADMINISTRADOR (ADMIN)
          </div>
          <h1 className="page-title">Gestão de Profissionais &amp; Salas da UBS</h1>
          <p className="page-subtitle">
            Cadastre os profissionais reais da unidade, crie as salas disponíveis e defina quem está atendendo em cada consultório.
          </p>
        </div>

        <div className="page-header-right" style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-header-outline"
            onClick={() => openProfModal()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <UserPlus size={16} color="#2563eb" />
            + Novo Profissional
          </button>

          <button
            type="button"
            className="btn-header-primary"
            onClick={() => openRoomModal()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <Plus size={16} />
            + Nova Sala / Consultório
          </button>
        </div>
      </div>

      {/* Tabs de Navegação */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('rooms')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.7rem 1.25rem',
            borderRadius: '12px',
            border: activeTab === 'rooms' ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
            backgroundColor: activeTab === 'rooms' ? '#eff6ff' : '#ffffff',
            color: activeTab === 'rooms' ? '#1d4ed8' : '#475569',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Building2 size={17} />
          Salas &amp; Consultórios ({rooms.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('professionals')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.7rem 1.25rem',
            borderRadius: '12px',
            border: activeTab === 'professionals' ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
            backgroundColor: activeTab === 'professionals' ? '#eff6ff' : '#ffffff',
            color: activeTab === 'professionals' ? '#1d4ed8' : '#475569',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Users size={17} />
          Profissionais Disponíveis ({professionals.length})
        </button>
      </div>

      {/* ================= CONTEÚDO: SALAS & CONSULTÓRIOS ================= */}
      {activeTab === 'rooms' && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f2d59' }}>
                Mapeamento de Salas e Escala Atual
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Selecione diretamente o profissional disponível para cada sala ou edite os consultórios da UBS.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
              Carregando salas cadastradas...
            </div>
          ) : rooms.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
              Nenhuma sala cadastrada ainda. Clique em "+ Nova Sala / Consultório" para começar.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="modern-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Sala / Consultório</th>
                    <th>Especialidade Padrão</th>
                    <th>Profissional em Atendimento</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room) => (
                    <tr key={room.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: '#0f2d59' }}>{room.name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{room.label}</div>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.3rem 0.7rem',
                            borderRadius: '999px',
                            backgroundColor: '#f1f5f9',
                            color: '#1e293b',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                          }}
                        >
                          <Stethoscope size={13} color="#2563eb" />
                          {formatServiceLabel(room.defaultService)}
                        </span>
                      </td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Link2 size={15} color="#2563eb" />
                          <select
                            value={room.assignedUserId || ''}
                            onChange={(e) => {
                              if (e.target.value === '__CUSTOM__') {
                                openRoomModal(room, true);
                                return;
                              }
                              handleQuickAssignRoom(room, e.target.value);
                            }}
                            style={{
                              padding: '0.45rem 0.75rem',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: '#f8fafc',
                              color: '#0f172a',
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              minWidth: '220px',
                            }}
                          >
                            <option value="">Sem profissional vinculado</option>
                            {professionals.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({formatRoleLabel(p.role)})
                              </option>
                            ))}
                            <option value="__CUSTOM__">✏️ Digitar outro nome manualmente...</option>
                          </select>
                        </div>
                        {room.assignedProfessional && !room.assignedUserId && (
                          <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 700, marginTop: '0.25rem' }}>
                            Profissional definido: {room.assignedProfessional}
                          </div>
                        )}
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => openRoomModal(room)}
                            title="Editar sala"
                            style={{
                              padding: '0.45rem 0.65rem',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: '#ffffff',
                              color: '#1e293b',
                              cursor: 'pointer',
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(room)}
                            title="Excluir sala"
                            style={{
                              padding: '0.45rem 0.65rem',
                              borderRadius: '8px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= CONTEÚDO: PROFISSIONAIS DISPONÍVEIS ================= */}
      {activeTab === 'professionals' && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f2d59' }}>
                Profissionais da Unidade Básica de Saúde
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Adicione médicos, enfermeiros, dentistas e recepcionistas reais para vinculá-los às salas de atendimento.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
              Carregando profissionais...
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="modern-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Profissional</th>
                    <th>Função / Registro</th>
                    <th>Unidade (UBS)</th>
                    <th>Salas Vinculadas</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {professionals.map((prof) => (
                    <tr key={prof.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: '#0f2d59' }}>{prof.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem' }}>
                          {prof.hasLoginAccess ? (
                            <>
                              <KeyRound size={12} color="#16a34a" />
                              <span>{prof.email}</span>
                            </>
                          ) : (
                            <span>Cadastro rápido de escala (sem senha de login)</span>
                          )}
                        </div>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.65rem',
                            borderRadius: '999px',
                            backgroundColor: prof.role === 'ADMIN' ? '#fef3c7' : '#eff6ff',
                            color: prof.role === 'ADMIN' ? '#92400e' : '#1d4ed8',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {formatRoleLabel(prof.role)}
                        </span>
                        {prof.registrationNumber && (
                          <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.2rem' }}>
                            {prof.registrationNumber}
                          </div>
                        )}
                      </td>

                      <td>
                        <span style={{ fontSize: '0.84rem', color: '#334155', fontWeight: 600 }}>
                          {prof.unit || 'UBS Centro - Dr. José Silva'}
                        </span>
                      </td>

                      <td>
                        {prof.assignedRooms && prof.assignedRooms.length > 0 ? (
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {prof.assignedRooms.map((r) => (
                              <span
                                key={r.id}
                                style={{
                                  padding: '0.2rem 0.55rem',
                                  borderRadius: '8px',
                                  backgroundColor: '#dcfce7',
                                  color: '#166534',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                }}
                              >
                                {r.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Nenhuma sala</span>
                        )}
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => openProfModal(prof)}
                            title="Editar profissional"
                            style={{
                              padding: '0.45rem 0.65rem',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: '#ffffff',
                              color: '#1e293b',
                              cursor: 'pointer',
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          {prof.email !== userProfile.email && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProf(prof)}
                              title="Remover profissional"
                              style={{
                                padding: '0.45rem 0.65rem',
                                borderRadius: '8px',
                                border: '1px solid #fecaca',
                                backgroundColor: '#fef2f2',
                                color: '#dc2626',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL: CRIAR / EDITAR SALA ================= */}
      {isRoomModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '480px',
              padding: '1.5rem',
              boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f2d59' }}>
                {editingRoom ? 'Editar Sala / Consultório' : 'Nova Sala / Consultório'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRoomModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                    Nome da Sala
                  </label>
                  <span className="required-field-hint">* Obrigatório</span>
                </div>
                <input
                  type="text"
                  placeholder="Ex: Consultório 01, Sala de Triagem..."
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Descrição / Identificação
                </label>
                <input
                  type="text"
                  placeholder="Ex: Consultório Médico - Clínico Geral"
                  value={roomLabel}
                  onChange={(e) => setRoomLabel(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Especialidade Padrão
                </label>
                <select
                  value={roomServiceType}
                  onChange={(e) => setRoomServiceType(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem', backgroundColor: '#ffffff' }}
                >
                  {SERVICE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                    Profissional Alocado nesta Sala
                  </label>
                  <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '2px' }}>
                    <button
                      type="button"
                      onClick={() => setRoomAssignMode('select')}
                      style={{
                        padding: '0.22rem 0.55rem',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        backgroundColor: roomAssignMode === 'select' ? '#ffffff' : 'transparent',
                        color: roomAssignMode === 'select' ? '#0f2d59' : '#64748b',
                        boxShadow: roomAssignMode === 'select' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      Da Equipe
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomAssignMode('custom')}
                      style={{
                        padding: '0.22rem 0.55rem',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        backgroundColor: roomAssignMode === 'custom' ? '#ffffff' : 'transparent',
                        color: roomAssignMode === 'custom' ? '#0f2d59' : '#64748b',
                        boxShadow: roomAssignMode === 'custom' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      Digitar Nome
                    </button>
                  </div>
                </div>

                {roomAssignMode === 'custom' ? (
                  <input
                    type="text"
                    placeholder="Digite o nome do médico ou profissional (ex: Dr. João)"
                    value={roomCustomProfName}
                    onChange={(e) => setRoomCustomProfName(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                ) : (
                  <select
                    value={roomAssignedUserId}
                    onChange={(e) => setRoomAssignedUserId(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem', backgroundColor: '#ffffff' }}
                  >
                    <option value="">Sem profissional vinculado</option>
                    {professionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatRoleLabel(p.role)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setIsRoomModalOpen(false)}
                  style={{ flex: 1, padding: '0.7rem', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingRoom}
                  style={{ flex: 1, padding: '0.7rem', borderRadius: '10px', border: 'none', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                >
                  {isSavingRoom ? 'Salvando...' : 'Salvar Sala'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CRIAR / EDITAR PROFISSIONAL ================= */}
      {isProfModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '1.5rem',
              boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f2d59' }}>
                {editingProf ? 'Editar Profissional' : 'Cadastrar Profissional na UBS'}
              </h3>
              <button
                type="button"
                onClick={() => setIsProfModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProf} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                    Nome Completo do Profissional
                  </label>
                  <span className="required-field-hint">* Obrigatório</span>
                </div>
                <input
                  type="text"
                  placeholder="Ex: Dr. João da Silva"
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                      Função / Cargo
                    </label>
                    <span className="required-field-hint">* Obrigatório</span>
                  </div>
                  <select
                    value={profRole}
                    onChange={(e) => setProfRole(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem', backgroundColor: '#ffffff' }}
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Registro (CRM / COREN / CRO)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: CRM-MA 12345"
                    value={profReg}
                    onChange={(e) => setProfReg(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Unidade Básica de Saúde
                  </label>
                  <select
                    value={profUnit}
                    onChange={(e) => setProfUnit(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem', backgroundColor: '#ffffff' }}
                  >
                    {UBS_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Telefone / Contato
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={15}
                    placeholder="(99) 99999-0000"
                    value={profPhone}
                    onChange={(e) => setProfPhone(formatPhoneMask(e.target.value))}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              {/* Opção de criar login de acesso ou apenas cadastro rápido */}
              <div style={{ padding: '0.85rem', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700, color: '#0f2d59' }}>
                  <input
                    type="checkbox"
                    checked={createLoginCredentials}
                    onChange={(e) => setCreateLoginCredentials(e.target.checked)}
                  />
                  Definir credenciais de login para este profissional (CPF, E-mail e Senha)
                </label>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#64748b' }}>
                  Se desmarcado, o profissional é cadastrado apenas para exibição e vinculação às salas da UBS.
                </p>

                {createLoginCredentials && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.85rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                          CPF
                        </label>
                        <input
                          type="text"
                          placeholder="000.000.000-00"
                          value={profCpf}
                          onChange={(e) => setProfCpf(formatCpfMask(e.target.value))}
                          style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                          {editingProf ? 'Nova Senha (opcional)' : 'Senha de Acesso'}
                        </label>
                        <input
                          type="password"
                          placeholder="Mínimo 6 caracteres"
                          value={profPassword}
                          onChange={(e) => setProfPassword(e.target.value)}
                          style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                        />
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                        E-mail de Acesso
                      </label>
                      <input
                        type="email"
                        placeholder="medico@ubs.saude.gov.br"
                        value={profEmail}
                        onChange={(e) => setProfEmail(e.target.value)}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => setIsProfModalOpen(false)}
                  style={{ flex: 1, padding: '0.7rem', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingProf}
                  style={{ flex: 1, padding: '0.7rem', borderRadius: '10px', border: 'none', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                >
                  {isSavingProf ? 'Salvando...' : 'Salvar Profissional'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminManagementPage;

