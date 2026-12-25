/**
 * Geração de .xlsx no navegador (ExcelJS) — custo zero de servidor.
 *
 * ADAPTADOR DO MODELO OFICIAL DA GESTÃO ACADÊMICA
 * ------------------------------------------------
 * Hoje o arquivo é montado com um layout limpo e institucional, pronto para
 * anexar no e-mail de aprovação. Quando o Matheus enviar o .xlsx oficial:
 * 1. Coloque o arquivo em `public/templates/gestao-academica.xlsx`.
 * 2. Em `preencherModeloOficial`, carregue o workbook com ExcelJS
 *    (`workbook.xlsx.load`) e escreva as respostas nas células do modelo,
 *    preservando formatação, logos e fórmulas.
 * 3. Mantenha `gerarPlanilhaGestaoAcademica` como fallback se o modelo
 *    ainda não estiver disponível.
 */
import ExcelJS from 'exceljs'
import {
  CABECALHOS_CORPO_DOCENTE,
  CABECALHOS_PROGRAMACAO,
  INTAKE_FIELDS,
  TIPOS_ATIVIDADE_PROGRAMACAO,
  TIPOS_PARTICIPACAO,
} from '../config/intakeSchema'
import { formatDateBR } from '../lib/dates'
import { linhasCorpoDocente, linhasProgramacao } from '../lib/intakeFlow'
import { STATUS_LABEL, type LinhaCorpoDocente, type LinhaProgramacao, type Solicitacao } from '../types'

const AZUL = 'FF21409A'
const AZUL_FUNDO = 'FF141B40'
const LARANJA = 'FFFE4900'
const CINZA = 'FFF6F8FB'

function headerFill(cell: ExcelJS.Cell, bg = AZUL_FUNDO) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
  cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, name: 'Calibri', size: 11 }
  cell.alignment = { vertical: 'middle', wrapText: true }
}

function applyBorder(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: 'FFD9DEE8' } },
    left: { style: 'thin', color: { argb: 'FFD9DEE8' } },
    bottom: { style: 'thin', color: { argb: 'FFD9DE8' } },
    right: { style: 'thin', color: { argb: 'FFD9DEE8' } },
  }
}

function downloadBuffer(buffer: ExcelJS.Buffer, filename: string) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function valorResposta(sol: Solicitacao, id: string): string {
  const v = sol.respostas[id]
  if (v === undefined || v === null || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não'
  if (Array.isArray(v)) {
    if (v.length === 0) return '—'
    if (typeof v[0] === 'string') return v.join(', ')
    return v.map((item) => Object.values(item as unknown as Record<string, string>).filter(Boolean).join(' · ')).join(' | ')
  }
  return String(v)
}

function dataPlanilha(valor: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return formatDateBR(valor)
  return valor
}

export async function montarWorkbookGestaoAcademica(sol: Solicitacao): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'CordEventos Unisinos'
  wb.created = new Date()

  const capa = wb.addWorksheet('Aprovação', { views: [{ showGridLines: false }] })
  capa.columns = [{ width: 36 }, { width: 62 }]
  capa.mergeCells('A1:B1')
  capa.getCell('A1').value = 'UNISINOS · GESTÃO DE EVENTOS'
  headerFill(capa.getCell('A1'), AZUL_FUNDO)
  capa.getRow(1).height = 28
  capa.mergeCells('A2:B2')
  capa.getCell('A2').value = 'PLANILHA PADRÃO DE APROVAÇÃO — GESTÃO ACADÊMICA'
  headerFill(capa.getCell('A2'), AZUL)
  capa.getRow(2).height = 22

  const linhas: [string, string][] = [
    ['Protocolo', sol.protocolo],
    ['Status', STATUS_LABEL[sol.status]],
    ['Nome do evento', sol.nomeEvento],
    ['Tipo', sol.tipo],
    ['Formato', sol.formato],
    ['Campus', sol.campus],
    ['Data', formatDateBR(sol.data)],
    ['Horário', `${sol.horaInicio} às ${sol.horaFim}`],
    ['Local', sol.localNome],
    ['Público estimado', String(sol.publicoEstimado)],
    ['Participantes internos', String(sol.participantesInternos ?? '—')],
    ['Participantes externos', String(sol.participantesExternos ?? 0)],
    ['Solicitante', sol.solicitanteNome],
    ['E-mail', sol.solicitanteEmail],
    ['Unidade', sol.unidade],
    ['Curso / área', sol.cursoArea],
    ['Centro de Custo aprovado', sol.centroCusto || '(preencher na aprovação)'],
    ['Nível de atenção', sol.nivelAtencao],
    ['Descrição', String(sol.respostas.descricao ?? '—')],
  ]
  linhas.forEach((par, i) => {
    const row = capa.getRow(4 + i)
    row.getCell(1).value = par[0]
    row.getCell(2).value = par[1]
    row.getCell(1).font = { bold: true, color: { argb: AZUL }, name: 'Calibri' }
    row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CINZA } }
    applyBorder(row.getCell(1))
    applyBorder(row.getCell(2))
    row.height = 20
  })

  const avisoRow = 4 + linhas.length + 1
  capa.mergeCells(`A${avisoRow}:B${avisoRow}`)
  capa.getCell(`A${avisoRow}`).value = 'Anexar este arquivo no e-mail de aprovação da Gestão Acadêmica. O Centro de Custo deve ser registrado no sistema após a aprovação.'
  capa.getCell(`A${avisoRow}`).font = { italic: true, color: { argb: LARANJA }, name: 'Calibri' }

  const respostas = wb.addWorksheet('Respostas')
  respostas.columns = [{ width: 42 }, { width: 70 }]
  respostas.getCell('A1').value = 'Pergunta'
  respostas.getCell('B1').value = 'Resposta'
  headerFill(respostas.getCell('A1'))
  headerFill(respostas.getCell('B1'))
  INTAKE_FIELDS.filter((f) => f.id !== 'avisoGestao' && f.id !== 'confirmacaoEnvio').forEach((field, idx) => {
    const row = respostas.getRow(idx + 2)
    row.getCell(1).value = field.label
    row.getCell(2).value = valorResposta(sol, field.id)
    applyBorder(row.getCell(1))
    applyBorder(row.getCell(2))
  })

  return wb
}

export async function montarWorkbookFichaCompleta(sol: Solicitacao): Promise<ExcelJS.Workbook> {
  const wb = await montarWorkbookGestaoAcademica(sol)
  const op = wb.addWorksheet('Operação')
  op.columns = [{ width: 36 }, { width: 62 }]
  op.getCell('A1').value = 'Campo operacional'
  op.getCell('B1').value = 'Valor'
  headerFill(op.getCell('A1'))
  headerFill(op.getCell('B1'))
  const ops: [string, string][] = [
    ['Produtor responsável', sol.produtorResponsavelId || '—'],
    ['Técnico responsável', sol.tecnicoResponsavelId || '—'],
    ['Equipe de execução no dia', sol.equipeExecucaoIds.join(', ') || 'A definir na escala'],
    ['Montagem', sol.montagemInicio || '—'],
    ['Desmontagem', sol.desmontagem || '—'],
    ['Aprovador do custo', sol.aprovadorCustoNome || '—'],
    ['Setor do aprovador', sol.aprovadorCustoSetor || '—'],
    ['E-mail do aprovador', sol.aprovadorCustoEmail || '—'],
    ['Janela de preparação', `${sol.janelaAntes} dia(s) antes / ${sol.janelaDepois} dia(s) depois`],
    ['Motivo de devolução', sol.motivoDevolucao || '—'],
  ]
  ops.forEach((par, i) => {
    const row = op.getRow(i + 2)
    row.getCell(1).value = par[0]
    row.getCell(2).value = par[1]
  })

  const hist = wb.addWorksheet('Histórico')
  hist.columns = [{ width: 24 }, { width: 28 }, { width: 28 }, { width: 60 }]
  ;['Quando', 'Quem', 'Ação', 'Detalhe'].forEach((h, i) => {
    hist.getCell(1, i + 1).value = h
    headerFill(hist.getCell(1, i + 1))
  })
  sol.historico.forEach((h, i) => {
    hist.getRow(i + 2).values = [h.quando, h.quemNome, h.acao, h.detalhe]
  })
  return wb
}

export async function gerarPlanilhaGestaoAcademica(sol: Solicitacao): Promise<ExcelJS.Buffer> {
  const wb = await montarWorkbookGestaoAcademica(sol)
  return wb.xlsx.writeBuffer()
}

export async function gerarFichaCompleta(sol: Solicitacao): Promise<ExcelJS.Buffer> {
  const wb = await montarWorkbookFichaCompleta(sol)
  return wb.xlsx.writeBuffer()
}

export async function baixarPlanilhaGestaoAcademica(sol: Solicitacao) {
  const buf = await gerarPlanilhaGestaoAcademica(sol)
  downloadBuffer(buf, `GestaoAcademica_${sol.protocolo}.xlsx`)
}

export async function baixarFichaCompleta(sol: Solicitacao) {
  const buf = await gerarFichaCompleta(sol)
  downloadBuffer(buf, `Ficha_${sol.protocolo}.xlsx`)
}

export async function baixarRelatorio(opts: {
  titulo: string
  linhas: Record<string, string | number>[]
  filename: string
  formato: 'xlsx' | 'csv'
}) {
  if (opts.formato === 'csv') {
    const cols = Object.keys(opts.linhas[0] ?? { vazio: '' })
    const csv = [cols.join(';'), ...opts.linhas.map((l) => cols.map((c) => String(l[c] ?? '')).join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = opts.filename.replace(/\.xlsx$/, '.csv')
    a.click()
    URL.revokeObjectURL(url)
    return
  }
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Relatório')
  const cols = Object.keys(opts.linhas[0] ?? { Indicador: '', Valor: '' })
  ws.addRow([opts.titulo])
  ws.addRow(cols)
  headerFill(ws.getCell(2, 1))
  cols.forEach((_, i) => headerFill(ws.getRow(2).getCell(i + 1)))
  opts.linhas.forEach((l) => ws.addRow(cols.map((c) => l[c] ?? '')))
  ws.columns = cols.map(() => ({ width: 28 }))
  const buf = await wb.xlsx.writeBuffer()
  downloadBuffer(buf, opts.filename)
}

export function montarWorkbookProgramacao(linhas: LinhaProgramacao[]): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'CordEventos Unisinos'
  const prog = wb.addWorksheet('Programação')
  prog.mergeCells(1, 1, 1, CABECALHOS_PROGRAMACAO.length)
  prog.getCell(1, 1).value = 'Programação do Evento'
  headerFill(prog.getCell(1, 1), AZUL_FUNDO)
  prog.getRow(1).height = 24
  CABECALHOS_PROGRAMACAO.forEach((cabecalho, i) => {
    const cell = prog.getCell(2, i + 1)
    cell.value = cabecalho
    headerFill(cell, AZUL)
    applyBorder(cell)
  })
  linhas.filter((linha) => linha.nome.trim()).forEach((linha, idx) => {
    const row = prog.getRow(idx + 3)
    const valores = [linha.nome, dataPlanilha(linha.data), linha.inicio, linha.fim, linha.local, linha.palestrante, linha.mediador]
    valores.forEach((valor, i) => {
      row.getCell(i + 1).value = valor
      applyBorder(row.getCell(i + 1))
    })
  })
  prog.columns = CABECALHOS_PROGRAMACAO.map(() => ({ width: 24 }))

  const dados = wb.addWorksheet('Dados')
  dados.getCell('A1').value = 'Tipo'
  headerFill(dados.getCell('A1'))
  TIPOS_ATIVIDADE_PROGRAMACAO.forEach((tipo, i) => {
    dados.getCell(i + 2, 1).value = tipo
  })
  dados.getColumn(1).width = 32
  return wb
}

export function montarWorkbookCorpoDocente(linhas: LinhaCorpoDocente[]): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'CordEventos Unisinos'
  const planilha = wb.addWorksheet('Planilha1')
  CABECALHOS_CORPO_DOCENTE.forEach((cabecalho, i) => {
    const cell = planilha.getCell(1, i + 1)
    cell.value = cabecalho
    headerFill(cell, AZUL)
    applyBorder(cell)
  })
  linhas.filter((linha) => linha.nome.trim()).forEach((linha, idx) => {
    const row = planilha.getRow(idx + 2)
    const valores = [linha.ra, linha.nome, linha.email, linha.tipoParticipacao, linha.cargaHoraria]
    valores.forEach((valor, i) => {
      row.getCell(i + 1).value = valor
      applyBorder(row.getCell(i + 1))
    })
  })
  planilha.columns = CABECALHOS_CORPO_DOCENTE.map(() => ({ width: 32 }))

  const dados = wb.addWorksheet('Dados')
  dados.getCell('A1').value = 'Tipo de Participação'
  headerFill(dados.getCell('A1'))
  TIPOS_PARTICIPACAO.forEach((tipo, i) => {
    dados.getCell(i + 2, 1).value = tipo
  })
  dados.getColumn(1).width = 42
  return wb
}

export async function gerarProgramacaoEvento(sol: Solicitacao): Promise<ExcelJS.Buffer> {
  const linhas = sol.programacaoEvento?.length ? sol.programacaoEvento : linhasProgramacao(sol.respostas.programacaoLinhas)
  return montarWorkbookProgramacao(linhas).xlsx.writeBuffer()
}

export async function gerarCorpoDocente(sol: Solicitacao): Promise<ExcelJS.Buffer> {
  const linhas = sol.corpoDocente?.length ? sol.corpoDocente : linhasCorpoDocente(sol.respostas.corpoDocenteLinhas)
  return montarWorkbookCorpoDocente(linhas).xlsx.writeBuffer()
}

export async function baixarProgramacaoEvento(sol: Solicitacao) {
  const buf = await gerarProgramacaoEvento(sol)
  downloadBuffer(buf, 'projetos-programacao.xlsx')
}

export async function baixarCorpoDocente(sol: Solicitacao) {
  const buf = await gerarCorpoDocente(sol)
  downloadBuffer(buf, 'projetos-corpo-docente-para-certificacao.xlsx')
}

/** Ponto de extensão: quando o modelo oficial existir, carregar e preencher aqui. */
export async function preencherModeloOficial(_sol: Solicitacao, _modelo: ArrayBuffer): Promise<ExcelJS.Workbook | null> {
  return null
}
