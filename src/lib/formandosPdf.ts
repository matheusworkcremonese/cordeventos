import type { FormandoFormatura, OrdenacaoFormandos, Solicitacao, StatusFormando } from '../types'
import { formatDateBR } from './dates'
import { completarFormando, ordenarFormandos, ROTULO_ORDENACAO_FORMANDOS } from './formandos'
import { CSS_IMPRESSAO_PB } from './pdfImpressao'

function escapar(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function rotuloStatusFormando(status: StatusFormando): string {
  if (status === 'Presente') return '✓ Presente'
  if (status === 'Cancelado') return '✕ Cancelado'
  return '○ Pendente'
}

export function classeStatusFormando(status: StatusFormando): string {
  if (status === 'Presente') return 'status-presente'
  if (status === 'Cancelado') return 'status-cancelado'
  return 'status-pendente'
}

export function contagemStatusFormandos(formandos: FormandoFormatura[]): Record<FormandoFormatura['status'], number> {
  const lista = formandos.map((item) => completarFormando(item))
  return {
    Presente: lista.filter((item) => item.status === 'Presente').length,
    Cancelado: lista.filter((item) => item.status === 'Cancelado').length,
    Pendente: lista.filter((item) => item.status === 'Pendente').length,
  }
}

export function htmlFormandosPdf(
  evento: Pick<Solicitacao, 'nomeEvento' | 'data' | 'localNome' | 'campus' | 'protocolo'>,
  formandos: FormandoFormatura[],
  ordem: OrdenacaoFormandos,
): string {
  const ordenados = ordenarFormandos(formandos, ordem)
  const contagem = contagemStatusFormandos(formandos)
  const linhas = ordenados.map((item, indice) => `
    <tr class="zebra-${indice % 2 === 0 ? 'impar' : 'par'} ${item.status === 'Cancelado' ? 'linha-cancelada' : ''}">
      <td>${escapar(item.nome)}</td>
      <td>${escapar(item.turma || '—')}</td>
      <td>${escapar(item.musica || '—')}</td>
      <td><span class="status-badge ${classeStatusFormando(item.status)}">${rotuloStatusFormando(item.status)}</span></td>
    </tr>`).join('')

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Formandos · ${escapar(evento.nomeEvento)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #141B40; margin: 0; }
    header { background: #141B40; color: #fff; padding: 20px 28px; }
    header p { margin: 4px 0 0; color: #d7dcf0; }
    main { padding: 24px 28px 40px; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    .muted { color: #5c6578; }
    ${CSS_IMPRESSAO_PB}
  </style>
</head>
<body>
  <header>
    <strong>UNISINOS</strong>
    <p>CordEventos · Lista de formandos</p>
  </header>
  <main>
    <h1>${escapar(evento.nomeEvento)}</h1>
    <p class="muted">${escapar(evento.protocolo)} · ${escapar(formatDateBR(evento.data))} · ${escapar(evento.campus)} · ${escapar(evento.localNome)}</p>
    <p>Ordenação: ${escapar(ROTULO_ORDENACAO_FORMANDOS[ordem])}</p>
    <p>Presente ${contagem.Presente} · Cancelado ${contagem.Cancelado} · Pendente ${contagem.Pendente}</p>
    <table>
      <thead><tr><th>Nome</th><th>Turma</th><th>Música</th><th>Status</th></tr></thead>
      <tbody>${linhas || '<tr><td colspan="4">Nenhum formando cadastrado.</td></tr>'}</tbody>
    </table>
  </main>
</body>
</html>`
}

export function exportarFormandosPdf(
  evento: Pick<Solicitacao, 'nomeEvento' | 'data' | 'localNome' | 'campus' | 'protocolo'>,
  formandos: FormandoFormatura[],
  ordem: OrdenacaoFormandos,
): void {
  const janela = window.open('', '_blank', 'width=900,height=700')
  if (!janela) return
  janela.document.open()
  janela.document.write(htmlFormandosPdf(evento, formandos, ordem))
  janela.document.close()
  janela.focus()
  janela.setTimeout(() => janela.print(), 250)
}
