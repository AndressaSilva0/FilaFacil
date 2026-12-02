import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  Users,
  Download,
  Building2,
  Activity,
  Award,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import type { InternalScreen } from '../components/AppLayout';
import { statsService, type AnalyticalReportResponse } from '../services/statsService';
import { roomService } from '../services/roomService';
import type { Room } from '../types';

interface StatisticsPageProps {
  onNavigate: (screen: InternalScreen) => void;
}

export const StatisticsPage: React.FC<StatisticsPageProps> = () => {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [report, setReport] = useState<AnalyticalReportResponse | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    statsService.getReports(period).then(setReport).catch(console.warn);
  }, [period]);

  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {});
  }, []);

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      await statsService.exportPdf();
    } catch (err: any) {
      alert(err.message || 'Erro ao exportar relatório em PDF.');
    } finally {
      setIsExporting(false);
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
            RELATÓRIOS &amp; DESEMPENHO OPERACIONAL • SUS UBS
          </div>
          <h1 className="page-title">Estatísticas de Atendimento</h1>
          <p className="page-subtitle">
            Indicadores de tempo de espera, produtividade dos consultórios e fluxo de acolhimento.
          </p>
        </div>

        <div className="page-header-right">
          <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '10px' }}>
            <button
              style={{
                border: 'none',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: period === 'today' ? '#ffffff' : 'transparent',
                color: period === 'today' ? '#0f2d59' : '#64748b',
                boxShadow: period === 'today' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
              onClick={() => setPeriod('today')}
            >
              Hoje
            </button>
            <button
              style={{
                border: 'none',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: period === 'week' ? '#ffffff' : 'transparent',
                color: period === 'week' ? '#0f2d59' : '#64748b',
                boxShadow: period === 'week' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
              onClick={() => setPeriod('week')}
            >
              Últimos 7 dias
            </button>
            <button
              style={{
                border: 'none',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: period === 'month' ? '#ffffff' : 'transparent',
                color: period === 'month' ? '#0f2d59' : '#64748b',
                boxShadow: period === 'month' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
              onClick={() => setPeriod('month')}
            >
              Este Mês
            </button>
          </div>

          <button
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', borderRadius: '10px' }}
            onClick={handleExportPdf}
            disabled={isExporting}
          >
            <Download size={16} />
            {isExporting ? 'Gerando PDF...' : 'Exportar Relatório PDF'}
          </button>
        </div>
      </div>

      {/* 4 Cards de Métricas */}
      <div className="stats-row">
        <StatCard
          label="Total Atendimentos"
          value={String(total)}
          unit="pacientes"
          icon={<Users size={24} />}
          iconColor="blue"
          accentColor="#2563eb"
          badge={{
            text: 'Volume consolidado',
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
          label="Em Aguardo / Salas"
          value={String(report?.waiting ?? 0)}
          unit="na fila agora"
          icon={<Award size={24} />}
          iconColor="yellow"
          accentColor="#f59e0b"
          badge={{
            text: `${rooms.length} salas cadastradas`,
            variant: 'green',
          }}
        />
      </div>

      {/* Grid de Seções de Análise */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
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
              <p style={{ fontSize: '0.78rem', color: '#64748b' }}>Volume e proporção no período selecionado ({report?.period || period})</p>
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
                Nenhum atendimento registrado neste período ainda.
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
                Fluxo por Faixa Horária
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#64748b' }}>Distribuição real de chamadas registradas</p>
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
