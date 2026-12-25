import { STATUS_LABEL, type ControleGrandeEvento, type Pessoa, type Solicitacao } from '../types'
import { formatDateBR } from './dates'
import { badgeStatusPdf, classeStatusPdf, CSS_IMPRESSAO_PB } from './pdfImpressao'

function escapar(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function dinheiro(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function resumoExecutivoGrandeEvento(evento: Solicitacao, controle: ControleGrandeEvento): string {
  const valores = controle.orcamentos.map((item) => item.valor).filter((valor) => valor > 0)
  const menor = valores.length ? Math.min(...valores) : 0
  const totalAprovado = controle.orcamentos.filter((item) => item.status === 'Aprovado').reduce((soma, item) => soma + item.valor, 0)
  const rmsAbertas = controle.rms.filter((item) => !/faturado|aprovado|conclu/i.test(item.status)).length
  return [
    `Evento ${evento.nomeEvento} (${evento.protocolo}) em ${formatDateBR(evento.data)}, ${evento.localNome}, público estimado ${evento.publicoEstimado}.`,
    valores.length
      ? `Há ${controle.orcamentos.length} orçamento(s)/cotação(ões). Menor valor: ${dinheiro(menor)}. Total aprovado: ${dinheiro(totalAprovado)}.`
      : 'Ainda não há cotações registradas.',
    controle.rms.length
      ? `${controle.rms.length} RM(s) registrada(s), ${rmsAbertas} ainda em andamento.`
      : 'Nenhuma RM registrada até o momento.',
    'Documento para compartilhar com Marketing, Financeiro e Suprimentos. O envio não é automático.',
  ].join(' ')
}

export function htmlGrandeEventoPdf(
  evento: Solicitacao,
  controle: ControleGrandeEvento,
  pessoas: Pessoa[],
): string {
  const produtor = pessoas.find((p) => p.id === evento.produtorResponsavelId)?.nome || 'A definir'
  const resumo = resumoExecutivoGrandeEvento(evento, controle)
  const orcamentos = controle.orcamentos.map((item, indice) => `
    <tr class="zebra-${indice % 2 === 0 ? 'impar' : 'par'} ${classeStatusPdf(item.status) === 'status-negativo' ? 'linha-negativa' : ''}">
      <td>${escapar(item.item)}</td>
      <td>${escapar(item.fornecedor || '—')}</td>
      <td>${escapar(dinheiro(item.valor))}</td>
      <td>${badgeStatusPdf(escapar(item.status))}</td>
    </tr>`).join('')
  const rms = controle.rms.map((item, indice) => `
    <tr class="zebra-${indice % 2 === 0 ? 'impar' : 'par'} ${classeStatusPdf(item.status) === 'status-negativo' ? 'linha-negativa' : ''}">
      <td>${escapar(item.numeroRm)}</td>
      <td>${escapar(item.fornecedor || '—')}</td>
      <td>${badgeStatusPdf(escapar(item.status))}</td>
    </tr>`).join('')

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Grande evento · ${escapar(evento.nomeEvento)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #141B40; margin: 0; }
    header { background: #141B40; color: #fff; padding: 20px 28px; }
    header p { margin: 4px 0 0; color: #d7dcf0; }
    main { padding: 24px 28px 40px; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    h2 { margin: 22px 0 8px; font-size: 16px; }
    .muted { color: #5c6578; }
    .resumo { background: #E5E7EB; border: 1px solid #9CA3AF; border-radius: 8px; padding: 12px 14px; }
    dl { display: grid; grid-template-columns: 180px 1fr; gap: 6px 12px; }
    dt { color: #5c6578; }
    dd { margin: 0; }
    ${CSS_IMPRESSAO_PB}
  </style>
</head>
<body>
  <header>
    <strong>UNISINOS</strong>
    <p>CordEventos · Grande evento · Marketing, Financeiro e Suprimentos</p>
  </header>
  <main>
    <h1>${escapar(evento.nomeEvento)}</h1>
    <p class="muted">${escapar(evento.protocolo)} · ${escapar(STATUS_LABEL[evento.status])}</p>
    <h2>Dados principais</h2>
    <dl>
      <dt>Data e horário</dt><dd>${escapar(formatDateBR(evento.data))} · ${escapar(evento.horaInicio)} às ${escapar(evento.horaFim)}</dd>
      <dt>Local</dt><dd>${escapar(evento.campus)} · ${escapar(evento.localNome)}</dd>
      <dt>Público estimado</dt><dd>${evento.publicoEstimado}</dd>
      <dt>Solicitante</dt><dd>${escapar(evento.solicitanteNome)} · ${escapar(evento.solicitanteEmail)}</dd>
      <dt>Produtor(a)</dt><dd>${escapar(produtor)}</dd>
      <dt>Centro de Custo</dt><dd>${escapar(evento.centroCusto || 'Ainda não informado')}</dd>
    </dl>
    <h2>Orçamentos / cotações</h2>
    <table>
      <thead><tr><th>Item</th><th>Fornecedor</th><th>Valor</th><th>Status</th></tr></thead>
      <tbody>${orcamentos || '<tr><td colspan="4">Nenhum orçamento registrado.</td></tr>'}</tbody>
    </table>
    <h2>RM / solicitações</h2>
    <table>
      <thead><tr><th>RM</th><th>Fornecedor</th><th>Status</th></tr></thead>
      <tbody>${rms || '<tr><td colspan="3">Nenhuma RM registrada.</td></tr>'}</tbody>
    </table>
    <h2>Resumo executivo</h2>
    <p class="resumo">${escapar(resumo)}</p>
  </main>
</body>
</html>`
}

export function exportarGrandeEventoPdf(evento: Solicitacao, controle: ControleGrandeEvento, pessoas: Pessoa[]): void {
  const janela = window.open('', '_blank', 'width=900,height=700')
  if (!janela) return
  janela.document.open()
  janela.document.write(htmlGrandeEventoPdf(evento, controle, pessoas))
  janela.document.close()
  janela.focus()
  janela.setTimeout(() => janela.print(), 250)
}
