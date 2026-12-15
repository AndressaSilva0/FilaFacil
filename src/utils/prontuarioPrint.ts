import type { HistoryDetailsResponse, HistoryItem } from '../services/historyService';
import { formatDuration } from './formatters';

function escapeHtml(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Gera e abre a impressão isolada em folha A4 única no padrão de prontuário/ficha ambulatorial UBS/SUS,
 * evitando replicação de telas do sistema ou paginação excessiva.
 */
export function printUbsProntuario(
  record: HistoryItem,
  details: HistoryDetailsResponse | null,
  unitName: string
): void {
  const isAttended = record.status === 'Atendido' || record.status === 'FINALIZADO';
  const waitMinutes = details?.waitTimeMinutes ?? record.waitTimeMinutes ?? null;
  const consultMinutes = details?.consultationDurationMinutes ?? record.consultationDurationMinutes ?? null;

  const arrivalDate = new Date(record.createdAt);
  const arrivalDateStr = arrivalDate.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const arrivalTimeStr = arrivalDate.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
  });
  const printedAtStr = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

  const timelineRows = (details?.timeline || [])
    .map((step) => {
      const timeStr = step.timestamp
        ? new Date(step.timestamp).toLocaleTimeString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '—';
      return `
        <tr>
          <td class="col-stage">${escapeHtml(step.stage)}</td>
          <td class="col-desc">${escapeHtml(step.description)}</td>
          <td class="col-time">${escapeHtml(timeStr)}</td>
        </tr>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Prontuário ${escapeHtml(record.code)} - ${escapeHtml(record.patientName)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #0f172a;
      font-size: 11px;
      line-height: 1.4;
      background: #ffffff;
    }
    .doc-wrapper {
      width: 100%;
      max-width: 740px;
      margin: 0 auto;
    }
    .sus-header {
      border: 1.5px solid #0f2d59;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8fafc;
    }
    .sus-org {
      font-size: 9px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .doc-title {
      font-size: 14px;
      font-weight: 800;
      color: #0f2d59;
      margin: 2px 0;
    }
    .doc-unit {
      font-size: 11px;
      font-weight: 700;
      color: #1e3a8a;
    }
    .ticket-box {
      text-align: right;
    }
    .ticket-code {
      display: inline-block;
      border: 1.5px solid #0f2d59;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 14px;
      font-weight: 800;
      color: #0f2d59;
      background: #ffffff;
    }
    .status-tag {
      margin-top: 4px;
      font-size: 10px;
      font-weight: 700;
      color: ${isAttended ? '#166534' : '#991b1b'};
      text-transform: uppercase;
    }
    .section {
      margin-bottom: 11px;
    }
    .section-title {
      background: #0f2d59;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 4px 8px;
      border-radius: 4px 4px 0 0;
    }
    table.info-grid {
      width: 100%;
      border-collapse: collapse;
    }
    table.info-grid td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      vertical-align: top;
    }
    .field-label {
      display: block;
      font-size: 8.5px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .field-val {
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
    }
    .notes-box {
      border: 1px solid #cbd5e1;
      border-top: none;
      padding: 8px 10px;
      min-height: 54px;
      font-size: 11px;
      color: #1e293b;
      background: #ffffff;
    }
    table.timeline-table {
      width: 100%;
      border-collapse: collapse;
    }
    table.timeline-table th,
    table.timeline-table td {
      border: 1px solid #cbd5e1;
      padding: 5px 8px;
      text-align: left;
      font-size: 10.5px;
    }
    table.timeline-table th {
      background: #f1f5f9;
      color: #334155;
      font-size: 9px;
      text-transform: uppercase;
    }
    .col-stage {
      width: 30%;
      font-weight: 700;
      color: #0f2d59;
    }
    .col-desc {
      width: 56%;
      color: #334155;
    }
    .col-time {
      width: 14%;
      text-align: right !important;
      font-weight: 700;
    }
    .signatures {
      margin-top: 26px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
    }
    .sig-box {
      text-align: center;
      padding-top: 22px;
    }
    .sig-line {
      border-top: 1px solid #334155;
      padding-top: 4px;
      font-size: 9.5px;
      color: #334155;
    }
    .doc-footer {
      margin-top: 18px;
      padding-top: 6px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 8.5px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="doc-wrapper">
    <div class="sus-header">
      <div>
        <div class="sus-org">Sistema Único de Saúde (SUS) • Atenção Primária à Saúde</div>
        <div class="doc-title">FICHA DE ATENDIMENTO AMBULATORIAL / PRONTUÁRIO</div>
        <div class="doc-unit">${escapeHtml(unitName)}</div>
      </div>
      <div class="ticket-box">
        <span class="ticket-code">${escapeHtml(record.code)}</span>
        <div class="status-tag">Situação: ${isAttended ? 'Atendido' : 'Ausente'}</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">1. Identificação do Cidadão(ã)</div>
      <table class="info-grid">
        <tr>
          <td colspan="2">
            <span class="field-label">Nome Completo do Paciente</span>
            <span class="field-val">${escapeHtml(record.patientName)}</span>
          </td>
          <td>
            <span class="field-label">Classificação Legal</span>
            <span class="field-val">${escapeHtml(record.priorityLabel || record.priority)}</span>
          </td>
        </tr>
        <tr>
          <td>
            <span class="field-label">CPF</span>
            <span class="field-val">${escapeHtml(record.cpf || 'Não informado')}</span>
          </td>
          <td>
            <span class="field-label">Cartão Nacional de Saúde (CNS)</span>
            <span class="field-val">${escapeHtml(record.cartaoSus || 'Não informado')}</span>
          </td>
          <td>
            <span class="field-label">Data e Hora de Chegada</span>
            <span class="field-val">${escapeHtml(arrivalDateStr)} às ${escapeHtml(arrivalTimeStr)}</span>
          </td>
        </tr>
      </table>
    </div>

    <div class="section">
      <div class="section-title">2. Dados do Atendimento Clínico</div>
      <table class="info-grid">
        <tr>
          <td>
            <span class="field-label">Especialidade / Serviço</span>
            <span class="field-val">${escapeHtml(record.serviceLabel || record.service)}</span>
          </td>
          <td>
            <span class="field-label">Consultório / Sala</span>
            <span class="field-val">${escapeHtml(record.room || 'Não informado')}</span>
          </td>
          <td>
            <span class="field-label">Profissional Responsável</span>
            <span class="field-val">${escapeHtml(record.professional || 'Não informado')}</span>
          </td>
        </tr>
        <tr>
          <td>
            <span class="field-label">Tempo de Espera</span>
            <span class="field-val">${escapeHtml(waitMinutes !== null ? formatDuration(waitMinutes) : '—')}</span>
          </td>
          <td>
            <span class="field-label">Duração da Consulta</span>
            <span class="field-val">${escapeHtml(consultMinutes !== null ? formatDuration(consultMinutes) : '—')}</span>
          </td>
          <td>
            <span class="field-label">CID-10 Registrado</span>
            <span class="field-val">${escapeHtml(record.cidCode || 'Não informado')}</span>
          </td>
        </tr>
      </table>
    </div>

    <div class="section">
      <div class="section-title">3. ${isAttended ? 'Queixa Principal / Observações Clínicas' : 'Motivo da Ausência / Observações'}</div>
      <div class="notes-box">${escapeHtml(record.notes || 'Sem observações registradas no sistema.')}</div>
    </div>

    ${
      timelineRows
        ? `
    <div class="section">
      <div class="section-title">4. Registro Auditado de Horários (Linha do Tempo)</div>
      <table class="timeline-table">
        <thead>
          <tr>
            <th>Etapa</th>
            <th>Descrição do Evento</th>
            <th style="text-align: right;">Horário</th>
          </tr>
        </thead>
        <tbody>
          ${timelineRows}
        </tbody>
      </table>
    </div>
    `
        : ''
    }

    <div class="signatures">
      <div class="sig-box">
        <div class="sig-line">Assinatura e Carimbo do Profissional (${escapeHtml(record.professional || 'Responsável')})</div>
      </div>
      <div class="sig-box">
        <div class="sig-line">Recepção / Acolhimento da UBS</div>
      </div>
    </div>

    <div class="doc-footer">
      <span>FilaFácil UBS • Registro Eletrônico de Acolhimento e Triagem SUS</span>
      <span>Impresso em: ${escapeHtml(printedAtStr)} (Horário de Brasília)</span>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  };

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(cleanup, 1500);
    }
  }, 150);
}

