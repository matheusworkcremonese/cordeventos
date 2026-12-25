import { normalizarItemRider } from './riderVoltagem'
import { CATEGORIAS_RIDER, type ItemRiderLocal, type Local } from '../types'
import { CSS_IMPRESSAO_PB } from './pdfImpressao'

function escapar(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function htmlRiderPdf(local: Local, descricao: string, fotoUrl: string, itens: ItemRiderLocal[]): string {
  const normalizados = itens.map((item) => normalizarItemRider(item))
  const grupos = CATEGORIAS_RIDER.map((categoria) => {
    const linhas = normalizados.filter((item) => item.categoria === categoria)
    if (!linhas.length) return ''
    const corpo = linhas.map((item, indice) => `
      <tr class="zebra-${indice % 2 === 0 ? 'impar' : 'par'}">
        <td>${escapar(item.equipamento)}</td>
        <td>${item.quantidade}</td>
        <td><span class="badge-pdf badge-voltagem">${escapar(item.voltagem || 'N/A')}</span></td>
        <td>${escapar(item.especificacao || '—')}</td>
        <td>${escapar(item.observacao || '—')}</td>
      </tr>`).join('')
    return `
      <h2>${escapar(categoria)}</h2>
      <table>
        <thead><tr><th>Equipamento</th><th>Qtd</th><th>Voltagem</th><th>Especificação / Modelo</th><th>Observação</th></tr></thead>
        <tbody>${corpo}</tbody>
      </table>`
  }).join('')

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Rider técnico · ${escapar(local.nome)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #141B40; margin: 0; }
    header { background: #141B40; color: #fff; padding: 20px 28px; }
    header p { margin: 4px 0 0; color: #d7dcf0; }
    main { padding: 24px 28px 40px; }
    img { width: 100%; max-height: 220px; object-fit: cover; border-radius: 8px; background: #141B40; }
    h1 { margin: 16px 0 6px; font-size: 26px; }
    h2 { margin: 22px 0 8px; font-size: 16px; }
    .muted { color: #5c6578; }
    ${CSS_IMPRESSAO_PB}
  </style>
</head>
<body>
  <header>
    <strong>UNISINOS</strong>
    <p>CordEventos · Rider técnico do local</p>
  </header>
  <main>
    <img src="${escapar(fotoUrl)}" alt="" />
    <h1>${escapar(local.nome)}</h1>
    <p class="muted">${escapar(local.campus)} · ${local.capacidade || '—'} lugares</p>
    <p>${escapar(descricao)}</p>
    ${grupos || '<p>Nenhum equipamento cadastrado.</p>'}
  </main>
</body>
</html>`
}

export function exportarRiderPdf(local: Local, descricao: string, fotoUrl: string, itens: ItemRiderLocal[]): void {
  const janela = window.open('', '_blank', 'width=900,height=700')
  if (!janela) return
  janela.document.open()
  janela.document.write(htmlRiderPdf(local, descricao, fotoUrl, itens))
  janela.document.close()
  janela.focus()
  janela.setTimeout(() => janela.print(), 250)
}
