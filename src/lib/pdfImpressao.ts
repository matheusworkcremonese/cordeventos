export const CSS_IMPRESSAO_PB = `
    html, body, table, th, td, tr, header, .status-badge, .badge-pdf, .resumo {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 8px; }
    th, td { border: 1px solid #9CA3AF; padding: 8px; text-align: left; font-size: 13px; }
    th { background: #D1D5DB; color: #111827; font-weight: 700; }
    tbody tr:nth-child(odd) { background: #FFFFFF; }
    tbody tr:nth-child(even) { background: #E5E7EB; }
    .status-badge, .badge-pdf {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      line-height: 1.35;
      white-space: nowrap;
    }
    .status-presente, .status-ok {
      font-weight: 700;
      border: 1.5px solid #111827;
      background: #E8F6EE;
      color: #14532D;
    }
    .status-cancelado, .status-negativo {
      font-weight: 700;
      border: 1.5px dashed #374151;
      background: #F3F4F6;
      color: #111827;
      text-decoration: line-through;
    }
    tr.linha-cancelada td, tr.linha-negativa td { text-decoration: line-through; }
    .status-pendente, .status-andamento {
      font-weight: 400;
      border: 1px solid #6B7280;
      background: #F9FAFB;
      color: #374151;
    }
    .badge-voltagem {
      font-weight: 700;
      border: 1.5px solid #111827;
      background: #F3F4F6;
      color: #111827;
    }
    @media print {
      html, body, table, th, td, tr, header, .status-badge, .badge-pdf, .resumo {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
`

export function classeStatusPdf(status: string): 'status-ok' | 'status-negativo' | 'status-andamento' {
  const texto = status.toLowerCase()
  if (/cancel|recus|reprov/.test(texto)) return 'status-negativo'
  if (/aguard|pendente|cota|abert|andamento/.test(texto)) return 'status-andamento'
  if (/aprov|fatur|conclu|respond|enviado|presente/.test(texto)) return 'status-ok'
  return 'status-andamento'
}

export function rotuloStatusPdf(status: string): string {
  const classe = classeStatusPdf(status)
  if (classe === 'status-ok') return `✓ ${status}`
  if (classe === 'status-negativo') return `✕ ${status}`
  return `○ ${status}`
}

export function badgeStatusPdf(status: string): string {
  return `<span class="status-badge ${classeStatusPdf(status)}">${rotuloStatusPdf(status)}</span>`
}
