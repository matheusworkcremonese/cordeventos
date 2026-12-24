import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { criarEstadoDemo } from '../src/data/demoSeed'
import {
  CABECALHOS_CORPO_DOCENTE,
  CABECALHOS_PROGRAMACAO,
  TIPOS_ATIVIDADE_PROGRAMACAO,
  TIPOS_PARTICIPACAO,
} from '../src/config/intakeSchema'
import {
  gerarCorpoDocente,
  gerarFichaCompleta,
  gerarPlanilhaGestaoAcademica,
  gerarProgramacaoEvento,
} from '../src/services/excelExport'

describe('geração de workbooks .xlsx', () => {
  const sol = criarEstadoDemo().solicitacoes.find((s) => s.id === 'sol-03')!

  it('gera a planilha padrão da Gestão Acadêmica com protocolo e evento', async () => {
    const buf = await gerarPlanilhaGestaoAcademica(sol)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf)
    expect(wb.getWorksheet('Aprovação')).toBeTruthy()
    expect(wb.getWorksheet('Respostas')).toBeTruthy()
    const capa = wb.getWorksheet('Aprovação')!
    const valores = capa.getSheetValues().flat().map(String)
    expect(valores.some((v) => v.includes(sol.protocolo))).toBe(true)
    expect(valores.some((v) => v.includes(sol.nomeEvento))).toBe(true)
  })

  it('gera a ficha completa com aba de operação', async () => {
    const buf = await gerarFichaCompleta(sol)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf)
    expect(wb.getWorksheet('Operação')).toBeTruthy()
    expect(wb.getWorksheet('Histórico')).toBeTruthy()
  })

  it('gera projetos-programacao.xlsx com aba Programação, título mesclado e aba Dados', async () => {
    const buf = await gerarProgramacaoEvento({
      ...sol,
      programacaoEvento: [{
        nome: 'Abertura',
        data: '2027-05-06',
        inicio: '08:30',
        fim: '09:00',
        local: 'Auditório Biblioteca',
        palestrante: 'Ana Souza',
        mediador: 'Bruno Lima',
      }],
    })
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf)
    expect(wb.worksheets.map((ws) => ws.name)).toEqual(['Programação', 'Dados'])
    const prog = wb.getWorksheet('Programação')!
    expect(prog.getCell('A1').value).toBe('Programação do Evento')
    expect(prog.getCell('A1').isMerged).toBe(true)
    CABECALHOS_PROGRAMACAO.forEach((cabecalho, i) => {
      expect(prog.getCell(2, i + 1).value).toBe(cabecalho)
    })
    expect(prog.getCell('A3').value).toBe('Abertura')
    const dados = wb.getWorksheet('Dados')!
    expect(TIPOS_ATIVIDADE_PROGRAMACAO).toHaveLength(10)
    TIPOS_ATIVIDADE_PROGRAMACAO.forEach((tipo, i) => {
      expect(dados.getCell(i + 2, 1).value).toBe(tipo)
    })
  })

  it('gera projetos-corpo-docente-para-certificacao.xlsx com Planilha1 e os 10 tipos', async () => {
    const buf = await gerarCorpoDocente({
      ...sol,
      corpoDocente: [{
        ra: '123',
        nome: 'Carla Mendes',
        email: 'carla@unisinos.br',
        tipoParticipacao: 'Palestrante',
        cargaHoraria: '2',
      }],
    })
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf)
    expect(wb.worksheets.map((ws) => ws.name)).toEqual(['Planilha1', 'Dados'])
    const planilha = wb.getWorksheet('Planilha1')!
    CABECALHOS_CORPO_DOCENTE.forEach((cabecalho, i) => {
      expect(planilha.getCell(1, i + 1).value).toBe(cabecalho)
    })
    expect(planilha.getCell('B2').value).toBe('Carla Mendes')
    const dados = wb.getWorksheet('Dados')!
    expect(TIPOS_PARTICIPACAO).toHaveLength(10)
    TIPOS_PARTICIPACAO.forEach((tipo, i) => {
      expect(dados.getCell(i + 2, 1).value).toBe(tipo)
    })
  })
})
