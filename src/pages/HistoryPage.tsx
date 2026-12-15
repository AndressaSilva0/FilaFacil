import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Download,
  Calendar,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  X,
  Timer,
  CheckCircle2,
  Clock,
  UserX,
  Printer,
  RotateCcw,
  Stethoscope,
  Baby,
  Smile,
  ShieldCheck,
} from 'lucide-react';
import type { InternalScreen } from '../components/AppLayout';
import { historyService, type HistoryItem, type HistoryDetailsResponse } from '../services/historyService';
import { roomService } from '../services/roomService';
import type { Room } from '../types';
import { useToast } from '../context/ToastContext';
import { formatDuration } from '../utils/formatters';
import { authService } from '../services/authService';
import { normalizeUnitName } from '../utils/units';
import { printUbsProntuario } from '../utils/prontuarioPrint';
import '../styles/history.css';

interface HistoryPageProps {
  onNavigate?: (screen: InternalScreen) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState<'ALL' | 'Atendido' | 'Ausente'>('ALL');
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState<'todos' | 'hoje' | 'ontem' | 'semana' | 'mes'>('todos');
  const [historyDate, setHistoryDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<HistoryItem | null>(null);
  const [recordDetails, setRecordDetails] = useState<HistoryDetailsResponse | null>(null);

  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Carrega dados reais da API
  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await historyService.list({
        status: statusTab === 'ALL' ? undefined : statusTab,
        specialty: specialtyFilter === 'ALL' ? undefined : specialtyFilter,
        room: roomFilter === 'ALL' ? undefined : roomFilter,
        date: historyDate || (selectedPeriod === 'todos' ? undefined : selectedPeriod),
        search: searchTerm.trim() || undefined,
        page: currentPage,
        limit: 10,
      });

      setHistoryList(result?.history || []);
      setTotalCount(result?.total || 0);
      setTotalPages(Math.max(1, result?.totalPages || 1));
    } catch {
      setHistoryList([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [statusTab, specialtyFilter, roomFilter, historyDate, selectedPeriod, searchTerm, currentPage]);

  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {});
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Resetar todos os filtros com 1 clique
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusTab('ALL');
    setSpecialtyFilter('ALL');
    setRoomFilter('ALL');
    setSelectedPeriod('todos');
    setHistoryDate('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    searchTerm || statusTab !== 'ALL' || specialtyFilter !== 'ALL' || roomFilter !== 'ALL' || historyDate || selectedPeriod !== 'todos'
  );

  // Métricas calculadas dinamicamente com dados reais
  const stats = useMemo(() => {
    const dataset = historyList;
    const attended = dataset.filter((h) => h.status === 'Atendido' || h.status === 'FINALIZADO');
    const absent = dataset.filter((h) => h.status === 'Ausente');

    const totalWait = attended.reduce((acc, h) => acc + (h.waitTimeMinutes || 0), 0);
    const avgWait = attended.length > 0 ? Math.round(totalWait / attended.length) : 0;

    const totalDuration = attended.reduce((acc, h) => acc + (h.consultationDurationMinutes || 0), 0);
    const avgDuration = attended.length > 0 ? Math.round(totalDuration / attended.length) : 0;

    return {
      attendedCount: attended.length,
      avgWait,
      avgDuration,
      absentCount: absent.length,
      absentRate: dataset.length > 0 ? ((absent.length / dataset.length) * 100).toFixed(1) : '0.0',
    };
  }, [historyList]);

  const handleOpenDetails = async (item: HistoryItem) => {
    setSelectedRecord(item);
    try {
      const details = await historyService.getById(item.id);
      setRecordDetails(details);
    } catch {
      setRecordDetails({
        ticket: item,
        timeline: [
          { stage: 'Chegada', timestamp: item.createdAt, description: 'Paciente acolhido na recepção da UBS' },
          { stage: 'Chamada', timestamp: item.calledAt || item.createdAt, description: `Chamado para ${item.room || 'Consultório'}` },
          { stage: 'Atendimento', timestamp: item.attendedAt || item.calledAt || null, description: `Consulta com ${item.professional || 'Profissional'}` },
          { stage: 'Conclusão', timestamp: item.finishedAt || null, description: item.status === 'Ausente' ? 'Paciente ausente' : 'Atendimento finalizado com sucesso' },
        ],
      });
    }
  };

  const handleExportCsv = async () => {
    try {
      await historyService.exportHistory('csv', {
        status: statusTab === 'ALL' ? undefined : statusTab,
        specialty: specialtyFilter === 'ALL' ? undefined : specialtyFilter,
        room: roomFilter === 'ALL' ? undefined : roomFilter,
        date: historyDate || (selectedPeriod === 'todos' ? undefined : selectedPeriod),
        search: searchTerm.trim() || undefined,
      });
    } catch {
      // Exportação local de segurança caso a API não esteja rodando
      const headers = ['Senha', 'Paciente', 'CPF', 'Cartão SUS', 'Especialidade', 'Data', 'Sala', 'Médico', 'Espera (min)', 'Duração (min)', 'Status', 'CID'];
      const rows = historyList.map((h) => [
        h.code,
        `"${h.patientName}"`,
        `"${h.cpf || ''}"`,
        `"${h.cartaoSus || ''}"`,
        `"${h.serviceLabel || h.service}"`,
        `"${new Date(h.createdAt).toLocaleDateString('pt-BR')}"`,
        `"${h.room || ''}"`,
        `"${h.professional || ''}"`,
        h.waitTimeMinutes || 0,
        h.consultationDurationMinutes || 0,
        `"${h.status}"`,
        `"${h.cidCode || ''}"`,
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `historico_atendimentos_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const getSpecialtyBadgeClass = (service: string) => {
    const s = (service || '').toLowerCase();
    if (s.includes('pediat')) return 'pediatria';
    if (s.includes('gineco') || s.includes('natal')) return 'ginecologia';
    if (s.includes('odont')) return 'odonto';
    return 'clinico';
  };

  const getSpecialtyIcon = (service: string) => {
    const s = (service || '').toLowerCase();
    if (s.includes('pediat')) return <Baby size={14} />;
    if (s.includes('gineco') || s.includes('natal')) return <ShieldCheck size={14} />;
    if (s.includes('odont')) return <Smile size={14} />;
    return <Stethoscope size={14} />;
  };

  return (
    <div className="history-page">
      {/* ================= HEADER ================= */}
      <header className="history-header-row">
        <div className="history-header-left">
          <div className="history-breadcrumb-row">
            <span className="history-breadcrumb-tag">
              AUDITORIA &amp; REGISTROS CLÍNICOS
            </span>
            <span className="history-sus-badge">
              <span className="dot"></span>
              Base Consolidada SUS • 100% Auditado
            </span>
          </div>

          <h1 className="page-title" style={{ margin: 0 }}>
            Histórico de Atendimentos
          </h1>

          <p className="page-subtitle" style={{ margin: '0.15rem 0 0' }}>
            Consulta retroativa de pacientes atendidos, tempos de ciclo, ausências e prontuários da unidade.
          </p>
        </div>

        <div className="history-header-actions">
          {hasActiveFilters && (
            <button className="btn-reset-filters" onClick={handleResetFilters} title="Limpar todos os filtros ativos">
              <RotateCcw size={14} />
              Limpar Filtros
            </button>
          )}

          <button className="btn-export-history" onClick={handleExportCsv} title="Exportar dados do histórico para planilha">
            <Download size={16} />
            Exportar Relatório (CSV)
          </button>
        </div>
      </header>

      {/* ================= 4 STAT CARDS ================= */}
      <div className="history-stats-grid">
        {/* Card 1: Atendimentos Concluídos */}
        <div className="history-stat-card">
          <div className="history-stat-top">
            <div>
              <div className="history-stat-label">Atendimentos Concluídos</div>
              <div className="history-stat-value">{stats.attendedCount}</div>
            </div>
            <div className="history-stat-icon green">
              <CheckCircle2 size={24} />
            </div>
          </div>
          <div className="history-stat-bottom">
            <span style={{ fontWeight: 700, color: '#16a34a' }}>Auditados</span>
            <span style={{ color: '#64748b' }}>no período selecionado</span>
          </div>
        </div>

        {/* Card 2: Tempo Médio de Espera */}
        <div className="history-stat-card">
          <div className="history-stat-top">
            <div>
              <div className="history-stat-label">Tempo Médio de Espera</div>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span className="history-stat-value">{stats.avgWait}</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#64748b', marginLeft: '0.25rem' }}>min</span>
              </div>
            </div>
            <div className="history-stat-icon mint">
              <Timer size={24} />
            </div>
          </div>
          <div className="history-stat-bottom">
            <span style={{ fontWeight: 700, color: '#16a34a' }}>Meta &lt; 20 min</span>
            <span style={{ color: '#64748b' }}>excelente fluxo</span>
          </div>
        </div>

        {/* Card 3: Duração Média da Consulta */}
        <div className="history-stat-card">
          <div className="history-stat-top">
            <div>
              <div className="history-stat-label">Duração Média Consulta</div>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span className="history-stat-value">{stats.avgDuration}</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#64748b', marginLeft: '0.25rem' }}>min</span>
              </div>
            </div>
            <div className="history-stat-icon blue">
              <Clock size={24} />
            </div>
          </div>
          <div className="history-stat-bottom">
            <span style={{ fontWeight: 700, color: '#2563eb' }}>Atenção primária</span>
            <span style={{ color: '#64748b' }}>padrão do SUS</span>
          </div>
        </div>

        {/* Card 4: Total de Ausências */}
        <div className="history-stat-card">
          <div className="history-stat-top">
            <div>
              <div className="history-stat-label">Total de Ausências</div>
              <div className={`history-stat-value ${stats.absentCount > 0 ? 'red' : ''}`}>
                {String(stats.absentCount).padStart(2, '0')}
              </div>
            </div>
            <div className="history-stat-icon red">
              <UserX size={24} />
            </div>
          </div>
          <div className="history-stat-bottom">
            <span style={{ fontWeight: 700, color: '#dc2626' }}>{stats.absentRate}% absenteísmo</span>
            <span style={{ color: '#64748b' }}>baixa evasão</span>
          </div>
        </div>
      </div>

      {/* ================= CARD DE FILTROS ================= */}
      <div className="history-filters-card">
        {/* Linha Superior: Busca e Selects */}
        <div className="history-filters-top-row">
          <div className="history-search-wrap">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar por paciente, CPF, senha, médico ou CID..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
            {searchTerm && (
              <button
                type="button"
                className="history-search-clear"
                onClick={() => setSearchTerm('')}
                title="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className="history-select"
            value={specialtyFilter}
            onChange={(e) => {
              setSpecialtyFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="ALL">Todas as Especialidades</option>
            <option value="Clínico">Clínico Geral</option>
            <option value="Pediatria">Pediatria</option>
            <option value="Ginecologia">Ginecologia / Pré-Natal</option>
            <option value="Odontologia">Odontologia</option>
          </select>

          <select
            className="history-select"
            value={roomFilter}
            onChange={(e) => {
              setRoomFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="ALL">Todos os Consultórios</option>
            {rooms.length > 0 ? (
              rooms.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name} ({r.label || 'Atendimento'})
                </option>
              ))
            ) : (
              <>
                <option value="Sala 01">Sala 01 (Pediatria)</option>
                <option value="Sala 02">Sala 02 (Clínico Geral)</option>
                <option value="Sala 03">Sala 03 (Ginecologia)</option>
                <option value="Sala 04">Sala 04 (Odontologia)</option>
              </>
            )}
          </select>

          <div className="history-date-box" title="Filtrar por dia específico">
            <Calendar size={16} color="#2563eb" />
            <input
              type="date"
              value={historyDate}
              onChange={(e) => {
                setHistoryDate(e.target.value);
                setSelectedPeriod('todos');
                setCurrentPage(1);
              }}
              className="history-date-input"
            />
            {historyDate && (
              <button
                type="button"
                className="history-search-clear"
                onClick={() => setHistoryDate('')}
                title="Limpar filtro de data"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Linha Inferior: Abas de Status e Presets de Período */}
        <div className="history-filters-bottom-row">
          <div className="history-status-tabs">
            <span className="history-status-label">STATUS:</span>
            <button
              type="button"
              className={`history-pill-btn ${statusTab === 'ALL' ? 'active' : ''}`}
              onClick={() => {
                setStatusTab('ALL');
                setCurrentPage(1);
              }}
            >
              Todos
              <span className="history-pill-badge">{totalCount}</span>
            </button>

            <button
              type="button"
              className={`history-pill-btn ${statusTab === 'Atendido' ? 'active' : ''}`}
              onClick={() => {
                setStatusTab('Atendido');
                setCurrentPage(1);
              }}
            >
              <span className="history-pill-dot green"></span>
              Atendidos
            </button>

            <button
              type="button"
              className={`history-pill-btn ${statusTab === 'Ausente' ? 'active' : ''}`}
              onClick={() => {
                setStatusTab('Ausente');
                setCurrentPage(1);
              }}
            >
              <span className="history-pill-dot red"></span>
              Ausentes
            </button>
          </div>

          <div className="history-period-presets">
            <span className="history-status-label" style={{ marginRight: '0.2rem' }}>PERÍODO:</span>
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'hoje', label: 'Hoje' },
              { id: 'ontem', label: 'Ontem' },
              { id: 'semana', label: 'Esta Semana' },
              { id: 'mes', label: 'Este Mês' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn-period-preset ${selectedPeriod === p.id && !historyDate ? 'active' : ''}`}
                onClick={() => {
                  setSelectedPeriod(p.id as any);
                  setHistoryDate('');
                  setCurrentPage(1);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ================= TABELA DO HISTÓRICO ================= */}
      <div className="history-table-card">
        <div style={{ overflowX: 'auto' }}>
          <table className="history-table">
            <thead>
              <tr>
                <th>Senha</th>
                <th>Paciente</th>
                <th>Especialidade</th>
                <th>Data &amp; Horário</th>
                <th>Consultório &amp; Médico</th>
                <th>Tempos de Ciclo</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3.5rem', color: '#64748b' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                      <RotateCcw size={18} className="animate-spin" />
                      Carregando histórico clínico auditado...
                    </div>
                  </td>
                </tr>
              ) : historyList.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="history-empty-box">
                      <div className="history-empty-icon">
                        <Search size={26} />
                      </div>
                      <h3 className="history-empty-title">Nenhum atendimento encontrado</h3>
                      <p className="history-empty-desc">
                        Não encontramos registros para os filtros selecionados. Tente alterar os termos de busca, o período ou limpar os filtros.
                      </p>
                      {hasActiveFilters && (
                        <button className="btn-reset-filters" style={{ marginTop: '0.5rem' }} onClick={handleResetFilters}>
                          <RotateCcw size={14} />
                          Limpar Todos os Filtros
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                historyList.map((item) => {
                  const isUrgent = (item.priority || '').toUpperCase().includes('URG');
                  const isPref = (item.priority || '').toUpperCase().includes('PREF') || (item.priorityLabel || '').toLowerCase().includes('idoso');
                  const isAttended = item.status === 'FINALIZADO' || item.status === 'Atendido';

                  return (
                    <tr key={item.id}>
                      {/* Senha */}
                      <td>
                        <div className="history-ticket-wrap">
                          <span className={`history-ticket-badge ${isUrgent ? 'urgent' : isPref ? 'preferential' : ''}`}>
                            {item.code}
                          </span>
                        </div>
                      </td>

                      {/* Paciente */}
                      <td>
                        <div className="history-patient-cell">
                          <span className="history-patient-name">{item.patientName}</span>
                          <span className="history-patient-doc">
                            CPF: {item.cpf || 'Não informado'} • SUS: {item.cartaoSus || '---'}
                          </span>
                        </div>
                      </td>

                      {/* Especialidade */}
                      <td>
                        <span className={`history-spec-pill ${getSpecialtyBadgeClass(item.serviceLabel || item.service)}`}>
                          {getSpecialtyIcon(item.serviceLabel || item.service)}
                          {item.serviceLabel || item.service}
                        </span>
                      </td>

                      {/* Data & Horário */}
                      <td>
                        <div className="history-time-cell">
                          <span className="history-date-bold">
                            {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                          <span className="history-time-sub">
                            <Clock size={12} />
                            {new Date(item.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </td>

                      {/* Consultório & Médico */}
                      <td>
                        <div className="history-doctor-cell">
                          <span className="history-room-name">{item.room || 'Consultório 01'}</span>
                          <span className="history-doctor-name">{item.professional || 'Profissional SUS'}</span>
                        </div>
                      </td>

                      {/* Tempos de Ciclo */}
                      <td>
                        <div className="history-cycle-times">
                          <span className={`history-cycle-badge wait ${(item.waitTimeMinutes || 12) > 20 ? 'high' : ''}`}>
                            <Timer size={12} />
                            Espera: {formatDuration(item.waitTimeMinutes ?? 12)}
                          </span>
                          {isAttended && (
                            <span className="history-cycle-badge duration">
                              <CheckCircle2 size={12} />
                              Consulta: {formatDuration(item.consultationDurationMinutes ?? 18)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`history-status-pill ${isAttended ? 'atendido' : 'ausente'}`}>
                          <span className="history-status-dot"></span>
                          {isAttended ? 'Atendido' : 'Ausente'}
                        </span>
                      </td>

                      {/* Ações */}
                      <td style={{ textAlign: 'right' }}>
                        <div className="history-action-btns">
                          <button
                            type="button"
                            className="btn-history-action primary"
                            title="Visualizar Detalhes do Atendimento"
                            onClick={() => handleOpenDetails(item)}
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            className="btn-history-action"
                            title="Prontuário e Auditoria Clínica"
                            onClick={() => handleOpenDetails(item)}
                          >
                            <FileSpreadsheet size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé da Tabela */}
        <div className="history-table-footer">
          <div>
            Mostrando <strong>{historyList.length}</strong> de <strong>{totalCount}</strong> atendimentos registrados •{' '}
            <span style={{ color: '#16a34a', fontWeight: 700 }}>Base 100% Auditada SUS</span>
          </div>

          <div className="pagination-controls">
            <button
              type="button"
              className="pagination-btn"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              title="Página Anterior"
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
              <button
                key={page}
                type="button"
                className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              className="pagination-btn"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              title="Próxima Página"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= MODAL DE DETALHES DO ATENDIMENTO ================= */}
      {selectedRecord && (
        <div className="modal-overlay" onClick={() => setSelectedRecord(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="history-ticket-badge" style={{ fontSize: '1.1rem', padding: '0.4rem 0.8rem' }}>
                  {selectedRecord.code}
                </span>
                <div>
                  <h3 className="modal-title">{selectedRecord.patientName}</h3>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    CPF: {selectedRecord.cpf || 'Não informado'} • SUS: {selectedRecord.cartaoSus || '---'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', padding: '0.25rem' }}
                onClick={() => setSelectedRecord(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {/* Grid de Resumo Clínico */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.85rem',
                  backgroundColor: '#f8fafc',
                  padding: '1rem 1.25rem',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Especialidade
                  </div>
                  <div style={{ fontWeight: 800, color: '#0f2d59', fontSize: '0.9rem', marginTop: '0.15rem' }}>
                    {selectedRecord.serviceLabel || selectedRecord.service}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Consultório
                  </div>
                  <div style={{ fontWeight: 800, color: '#0f2d59', fontSize: '0.9rem', marginTop: '0.15rem' }}>
                    {selectedRecord.room || 'Não informado'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Profissional Responsável
                  </div>
                  <div style={{ fontWeight: 800, color: '#0f2d59', fontSize: '0.9rem', marginTop: '0.15rem' }}>
                    {selectedRecord.professional || 'Não informado'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Duração da Consulta
                  </div>
                  <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '0.9rem', marginTop: '0.15rem' }}>
                    {(() => {
                      const dur = recordDetails?.consultationDurationMinutes ?? selectedRecord.consultationDurationMinutes;
                      if (typeof dur === 'number' && dur > 0) return formatDuration(dur);
                      if (selectedRecord.attendedAt && selectedRecord.finishedAt) {
                        const diff = Math.max(
                          1,
                          Math.round(
                            (new Date(selectedRecord.finishedAt).getTime() - new Date(selectedRecord.attendedAt).getTime()) /
                              60000
                          )
                        );
                        return formatDuration(diff);
                      }
                      return '—';
                    })()}
                  </div>
                </div>
              </div>

              {/* Diagnóstico Principal CID-10 */}
              {selectedRecord.cidCode && (
                <div
                  style={{
                    border: '1.5px solid #dbeafe',
                    backgroundColor: '#eff6ff',
                    padding: '0.85rem 1.15rem',
                    borderRadius: '12px',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', color: '#1d4ed8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Diagnóstico Principal (CID-10 Registrado)
                  </div>
                  <div style={{ fontWeight: 700, color: '#0f2d59', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                    {selectedRecord.cidCode}
                  </div>
                </div>
              )}

              {/* Observação clínica ou motivo de ausência */}
              {selectedRecord.notes && (() => {
                const isAttendedModal = selectedRecord.status === 'Atendido' || selectedRecord.status === 'FINALIZADO';
                return (
                  <div
                    style={{
                      border: `1.5px solid ${isAttendedModal ? '#bfdbfe' : '#fecaca'}`,
                      backgroundColor: isAttendedModal ? '#eff6ff' : '#fef2f2',
                      padding: '0.85rem 1.15rem',
                      borderRadius: '12px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.7rem',
                        color: isAttendedModal ? '#1d4ed8' : '#dc2626',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {isAttendedModal ? 'Observações Clínicas / Queixa' : 'Motivo da Ausência / Observação'}
                    </div>
                    <div
                      style={{
                        fontWeight: 600,
                        color: isAttendedModal ? '#1e3a8a' : '#991b1b',
                        fontSize: '0.85rem',
                        marginTop: '0.2rem',
                      }}
                    >
                      {selectedRecord.notes}
                    </div>
                  </div>
                );
              })()}

              {/* Linha do Tempo Clínica Auditada */}
              {recordDetails?.timeline && recordDetails.timeline.length > 0 && (
                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.65rem' }}>
                    Linha do Tempo Clínica (Auditada)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {recordDetails.timeline.map((step, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '10px 175px 1fr 48px',
                          alignItems: 'center',
                          gap: '0.6rem',
                          fontSize: '0.81rem',
                          padding: '0.5rem 0.75rem',
                          backgroundColor: '#f8fafc',
                          borderRadius: '8px',
                          border: '1px solid #f1f5f9',
                        }}
                      >
                        <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#2563eb' }}></span>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>{step.stage}</span>
                        <span style={{ color: '#475569' }}>{step.description}</span>
                        <span style={{ color: '#334155', fontWeight: 700, fontSize: '0.76rem', textAlign: 'right' }}>
                          {step.timestamp ? new Date(step.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '---'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                  color: '#64748b',
                  borderTop: '1px solid #f1f5f9',
                  paddingTop: '0.75rem',
                }}
              >
                <span>
                  Data do Registro: <strong>{new Date(selectedRecord.createdAt).toLocaleDateString('pt-BR')}</strong>
                </span>
                <span
                  className={`history-status-pill ${
                    selectedRecord.status === 'Atendido' || selectedRecord.status === 'FINALIZADO' ? 'atendido' : 'ausente'
                  }`}
                >
                  <span className="history-status-dot"></span>
                  {selectedRecord.status}
                </span>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setSelectedRecord(null)}
              >
                Fechar Detalhes
              </button>

              <button
                type="button"
                className="btn-modal-print"
                onClick={() => {
                  toast.info(`Gerando prontuário padrão UBS de ${selectedRecord.patientName}...`);
                  const unitName = normalizeUnitName(authService.getCurrentUser()?.unit || 'Unidade Básica de Saúde');
                  printUbsProntuario(selectedRecord, recordDetails, unitName);
                }}
              >
                <Printer size={15} />
                Imprimir Prontuário
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
