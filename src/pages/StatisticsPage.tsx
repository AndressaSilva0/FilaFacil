import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  Users,
  Download,
  Building2,
  Activity,
  Award,
  FileSpreadsheet,
  Printer,
  Calendar,
  FileText,
  RefreshCw,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import type { InternalScreen } from '../components/AppLayout';
import { statsService, type AnalyticalReportResponse } from '../services/statsService';
import { roomService } from '../services/roomService';
import type { Room } from '../types';
import { useToast } from '../context/ToastContext';
import { formatDuration } from '../utils/formatters';

interface StatisticsPageProps {
  onNavigate: (screen: InternalScreen) => void;
}

export const StatisticsPage: React.FC<StatisticsPageProps> = () => {
  const { toast } = useToast();
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'custom'>('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');
  const [report, setReport] = useState<AnalyticalReportResponse | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'csv' | null>(null);

  const buildFilterParams = useCallback(() => {
    return {
      period,
      startDate: period === 'custom' ? startDate || undefined : undefined,
      endDate: period === 'custom' ? endDate || undefined : undefined,
      specialty: specialtyFilter === 'ALL' ? undefined : specialtyFilter,
      room: roomFilter === 'ALL' ? undefined : roomFilter,
    };
  }, [period, startDate, endDate, specialtyFilter, roomFilter]);

  const loadReport = useCallback(async () => {
    if (period === 'custom' && !startDate && !endDate) return;
    setIsLoading(true);
    try {
      const data = await statsService.getReports(buildFilterParams());
      setReport(data);
    } catch (err) {
      console.warn('Erro ao gerar relatório:', err);
    } finally {
      setIsLoading(false);
    }
  }, [period, startDate, endDate, buildFilterParams]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {});
  }, []);

  const handleExport = async (format: 'pdf' | 'csv') => {
    setExportingFormat(format);
    try {
      await statsService.exportReport(format, buildFilterParams());
      toast.success(`Relatório ${format.toUpperCase()} gerado com sucesso!`);
    } catch (err: any) {
      toast.error(err.message || `Erro ao gerar relatório em ${format.toUpperCase()}.`);
    } finally {
      setExportingFormat(null);
    }
  };

  const total = report?.total ?? 0;
  const attended = report?.attended ?? 0;
  const avgWait = report?.averageWaitMinutes ?? 0;
  const attendanceRate = total > 0 ? ((attended / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="statistics-page">
      {/* Header */}
      <div className="page-header-row">
        <div className="page-header-left">
          <div className="page-breadcrumb">
            <span className="dot"></span>
            CENTRAL DE RELATÓRIOS &amp; ESTATÍSTICAS • SUS UBS
          </div>
          <h1 className="page-title">Estatísticas &amp; Gerador de Relatórios</h1>
          <p className="page-subtitle">
            Gere relatórios analíticos em PDF ou planilha CSV por período, especialidade ou consultório.
          </p>
        </div>

        <div className="page-header-right" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            className="btn-header-outline"
            onClick={loadReport}
            disabled={isLoading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <RefreshCw size={15} />
            {isLoading ? 'Atualizando...' : 'Atualizar Prévia'}
          </button>

          <button
            className="btn-header-outline"
            onClick={() => window.print()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <Printer size={15} />
            Imprimir
          </button>

          <button
            className="btn-header-outline"
            onClick={() => handleExport('csv')}
            disabled={exportingFormat !== null}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: '#065f46', borderColor: '#a7f3d0', backgroundColor: '#ecfdf5' }}
          >
            <FileSpreadsheet size={16} />
            {exportingFormat === 'csv' ? 'Gerando CSV...' : 'Exportar CSV (Excel)'}
          </button>

          <button
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', borderRadius: '10px' }}
            onClick={() => handleExport('pdf')}
            disabled={exportingFormat !== null}
          >
            <Download size={16} />
            {exportingFormat === 'pdf' ? 'Gerando PDF...' : 'Gerar Relatório PDF'}
          </button>
        </div>
      </div>

      {/* Painel de Filtros do Gerador de Relatório */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '1.15rem 1.4rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.4rem', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '10px', flexWrap: 'wrap' }}>
          {[
            { id: 'today', label: 'Hoje' },
            { id: 'week', label: 'Últimos 7 dias' },
            { id: 'month', label: 'Este Mês' },
            { id: 'custom', label: 'Período Personalizado' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id as any)}
              style={{
                border: 'none',
                padding: '0.48rem 0.9rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: period === opt.id ? '#ffffff' : 'transparent',
                color: period === opt.id ? '#0f2d59' : '#64748b',
                boxShadow: period === opt.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {period === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Calendar size={15} color="#2563eb" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="Data inicial"
                style={{ padding: '0.42rem 0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
              />
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>até</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="Data final"
                style={{ padding: '0.42rem 0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
              />
            </div>
          )}

          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            style={{ padding: '0.48rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 600, backgroundColor: '#ffffff' }}
          >
            <option value="ALL">Todas as Especialidades</option>
            <option value="Clínico Geral">Clínico Geral</option>
            <option value="Pediatria">Pediatria</option>
            <option value="Ginecologia">Ginecologia</option>
            <option value="Odontologia">Odontologia</option>
            <option value="Enfermagem">Enfermagem</option>
            <option value="Triagem">Triagem</option>
            <option value="Vacinação">Vacinação</option>
          </select>

          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            style={{ padding: '0.48rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 600, backgroundColor: '#ffffff' }}
          >
            <option value="ALL">Todas as Salas / Consultórios</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Cards de Métricas */}
      <div className="stats-row">
        <StatCard
          label="Total no Período"
          value={String(total)}
          unit="registros"
          icon={<Users size={24} />}
          iconColor="blue"
          accentColor="#2563eb"
          badge={{
            text: `${attended} atendidos`,
            variant: 'green',
            icon: <TrendingUp size={12} />,
          }}
        />

        <StatCard
          label="Tempo Médio Espera"
          value={String(avgWait)}
          unit="minutos"
          icon={<Clock size={24} />}
          iconColor="teal"
          accentColor="#06b6d4"
          badge={{
            text: avgWait <= 20 ? 'Dentro da meta (< 20 min)' : 'Acima da meta',
            variant: avgWait <= 20 ? 'green' : 'blue',
            icon: <CheckCircle2 size={12} />,
          }}
        />

        <StatCard
          label="Taxa Comparecimento"
          value={`${attendanceRate}%`}
          unit="presentes"
          icon={<CheckCircle2 size={24} />}
          iconColor="green"
          accentColor="#16a34a"
          badge={{
            text: `${report?.absenteeismRate || '0%'} absenteísmo`,
            variant: 'blue',
          }}
        />

        <StatCard
          label="Duração Média Consulta"
          value={String(report?.averageConsultationMinutes ?? 0)}
          unit="minutos"
          icon={<Award size={24} />}
          iconColor="yellow"
          accentColor="#f59e0b"
          badge={{
            text: `${report?.waiting ?? 0} na fila agora`,
            variant: 'green',
          }}
        />
      </div>

      {/* Resumo Analítico Automático (espelho da análise executiva do PDF) */}
      <div
        style={{
          marginTop: '1.5rem',
          backgroundColor: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderLeft: `4px solid ${avgWait <= 20 || attended === 0 ? '#16a34a' : '#dc2626'}`,
          borderRadius: '14px',
          padding: '1.1rem 1.35rem',
        }}
      >
        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f2d59', marginBottom: '0.45rem' }}>
          Diagnóstico Automático do Período ({report?.periodLabel || period})
        </div>
        <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.55 }}>
          {attended === 0 && (report?.absent ?? 0) === 0 ? (
            <>Nenhum atendimento finalizado ou ausência registrada neste recorte ({report?.waiting ?? 0} paciente(s) na fila).</>
          ) : (
            <>
              Foram finalizados <strong>{attended} atendimento(s)</strong> (duração média de{' '}
              <strong>{formatDuration(report?.averageConsultationMinutes ?? 0)}</strong>), com taxa de comparecimento de{' '}
              <strong>{attendanceRate}%</strong> e espera média de <strong>{formatDuration(avgWait)}</strong> —{' '}
              <strong style={{ color: avgWait <= 20 ? '#15803d' : '#b91c1c' }}>
                {avgWait <= 20 ? 'dentro da meta do SUS (<= 20 min)' : `acima da meta do SUS (+${formatDuration(avgWait - 20)})`}
              </strong>
              .
              {report?.bySpecialty?.[0] && (
                <>
                  {' '}Especialidade mais procurada: <strong>{report.bySpecialty[0].specialty}</strong> (
                  {report.bySpecialty[0].count} atendimento(s) / {report.bySpecialty[0].percentage}%).
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Grid de Seções de Análise */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
        {/* Distribuição por Especialidade */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f2d59' }}>
                Atendimentos por Especialidade
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#64748b' }}>Período: {report?.periodLabel || period}</p>
            </div>
            <Activity size={20} color="#2563eb" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {report?.bySpecialty && report.bySpecialty.length > 0 ? (
              report.bySpecialty.map((item) => (
                <div key={item.specialty}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    <span style={{ color: '#1e293b' }}>{item.specialty}</span>
                    <span style={{ color: '#2563eb' }}>{item.count} pacientes ({item.percentage}%)</span>
                  </div>
                  <div style={{ height: 10, backgroundColor: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, Math.max(item.count > 0 ? 5 : 0, parseFloat(item.percentage)))}%`, height: '100%', backgroundColor: '#2563eb', borderRadius: 999 }}></div>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '0.88rem' }}>
                Nenhum atendimento registrado neste período.
              </div>
            )}
          </div>
        </div>

        {/* Horários de Pico */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f2d59' }}>
                Fluxo por Faixa Horária (BRT)
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#64748b' }}>Distribuição real no horário de Brasília</p>
            </div>
            <Clock size={20} color="#16a34a" />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 160, paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
            {(report?.hourlyFlow && report.hourlyFlow.length > 0
              ? report.hourlyFlow
              : [
                  { hour: '07h', count: 0 },
                  { hour: '08h', count: 0 },
                  { hour: '09h', count: 0 },
                  { hour: '10h', count: 0 },
                  { hour: '11h', count: 0 },
                  { hour: '13h', count: 0 },
                  { hour: '14h', count: 0 },
                  { hour: '15h', count: 0 },
                ]
            ).map((col) => {
              const maxVal = Math.max(10, ...(report?.hourlyFlow?.map((h) => h.count) || [10]));
              const hPct = col.count > 0 ? `${Math.min(100, Math.max(15, (col.count / maxVal) * 100))}%` : '4%';
              const peak = col.count > 0 && col.count >= maxVal * 0.75;
              return (
                <div key={col.hour} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', flex: 1 }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: peak ? '#2563eb' : '#64748b' }}>
                    {col.count}
                  </span>
                  <div style={{
                    width: '65%',
                    height: hPct,
                    backgroundColor: col.count === 0 ? '#e2e8f0' : peak ? '#2563eb' : '#93c5fd',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.3s ease',
                  }}></div>
                  <span style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 500 }}>{col.hour}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Prévia da Tabela Detalhada do Relatório */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        padding: '1.5rem',
        marginTop: '1.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f2d59' }}>
              Prévia Detalhada do Relatório ({report?.attendances?.length || 0} registro(s))
            </h2>
            <p style={{ fontSize: '0.78rem', color: '#64748b' }}>
              Estes registros compõem o PDF analítico e a planilha CSV exportada
            </p>
          </div>
          <FileText size={20} color="#2563eb" />
        </div>

        {!report?.attendances || report.attendances.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '0.9rem' }}>
            Nenhum atendimento finalizado ou ausência registrada para os filtros selecionados.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="modern-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Senha</th>
                  <th>Paciente</th>
                  <th>Especialidade</th>
                  <th>Consultório / Profissional</th>
                  <th>Data e Hora</th>
                  <th>Espera</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {report.attendances.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 800, color: '#0f2d59' }}>{item.code}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.patientName}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{item.priorityLabel}</div>
                    </td>
                    <td>{item.serviceLabel}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.room}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{item.professional}</div>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: '#475569' }}>{item.dateFormatted}</td>
                    <td style={{ fontWeight: 600 }}>
                      {item.waitTimeMinutes !== null ? formatDuration(item.waitTimeMinutes) : '—'}
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '0.2rem 0.6rem',
                          borderRadius: '999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: item.status === 'Atendido' ? '#dcfce7' : '#fee2e2',
                          color: item.status === 'Atendido' ? '#166534' : '#991b1b',
                        }}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Consultórios da Unidade */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        padding: '1.5rem',
        marginTop: '1.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f2d59' }}>
              Salas &amp; Consultórios Cadastrados
            </h2>
            <p style={{ fontSize: '0.78rem', color: '#64748b' }}>Profissionais vinculados em tempo real no banco de dados</p>
          </div>
          <Building2 size={20} color="#2563eb" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          {rooms.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: '0.88rem', padding: '1rem' }}>
              Nenhuma sala cadastrada no momento.
            </div>
          ) : (
            rooms.map((r) => (
              <div key={r.id} style={{ padding: '1rem', border: '1px solid #f1f5f9', borderRadius: '12px', backgroundColor: '#fafbfc' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.9rem' }}>{r.name}</span>
                  <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#16a34a', backgroundColor: '#f0fdf4', padding: '0.2rem 0.5rem', borderRadius: 999 }}>Ativo</span>
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{r.assignedProfessional || 'Sem profissional vinculado'}</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{r.label || r.defaultService}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default StatisticsPage;
