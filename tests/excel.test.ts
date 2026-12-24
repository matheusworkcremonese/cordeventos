import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { gerarFichaCompleta, gerarPlanilhaGestaoAcademica } from '../src/services/excelExport'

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
})
