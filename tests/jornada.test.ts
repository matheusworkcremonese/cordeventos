import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import {
  avaliar5x2,
  calcularSaldoDia,
  horarioPadraoBase,
  intervaloAutomaticoMin,
  jornadaLiquidaMin,
  vincularEventoDia,
} from '../src/lib/jornada'
import type { EscalaDia, Pessoa } from '../src/types'

function pessoaBase(): Pessoa {
  const demo = criarEstadoDemo()
  return { ...demo.pessoas.find((p) => p.apelido === 'Kelly')!, horarioPadrao: horarioPadraoBase('8h') }
}

describe('intervalo CLT e banco de horas', () => {
  it('aplica 1h no turno de 8h e 15 min no turno de 6h', () => {
    expect(intervaloAutomaticoMin('8h', 9 * 60)).toBe(60)
    expect(intervaloAutomaticoMin('6h', 6 * 60 + 15)).toBe(15)
    expect(jornadaLiquidaMin('08:00', '17:00', 60)).toBe(480)
    expect(jornadaLiquidaMin('14:00', '20:15', 15)).toBe(360)
  })

  it('zera o banco em dia normal e credita hora extra', () => {
    const p = pessoaBase()
    const normal: EscalaDia[] = [{ id: '1', pessoaId: p.id, data: '2027-08-18', tipo: 'turno', status: 'trabalho', turnoInicio: '08:00', turnoFim: '17:00' }]
    const extra: EscalaDia[] = [{ id: '2', pessoaId: p.id, data: '2027-08-18', tipo: 'turno', status: 'trabalho', turnoInicio: '08:00', turnoFim: '18:00' }]
    expect(calcularSaldoDia(p, '2027-08-18', normal).saldoMin).toBe(0)
    expect(calcularSaldoDia(p, '2027-08-18', extra).saldoMin).toBe(60)
  })

  it('credita trabalho em folga e debita compensação', () => {
    const p = pessoaBase()
    const sabado: EscalaDia[] = [{ id: '3', pessoaId: p.id, data: '2027-08-21', tipo: 'turno', status: 'trabalho', turnoInicio: '08:00', turnoFim: '17:00' }]
    const compensacao: EscalaDia[] = [{ id: '4', pessoaId: p.id, data: '2027-08-18', tipo: 'banco_horas', status: 'compensacao' }]
    expect(calcularSaldoDia(p, '2027-08-21', sabado).saldoMin).toBe(480)
    expect(calcularSaldoDia(p, '2027-08-18', compensacao).saldoMin).toBe(-480)
  })
})

describe('escala 5x2 e eventos do dia', () => {
  it('aprova 5 dias e 2 folgas e alerta excesso ou trabalho em folga padrão', () => {
    const p = pessoaBase()
    const semana = ['2027-08-16', '2027-08-17', '2027-08-18', '2027-08-19', '2027-08-20', '2027-08-21', '2027-08-22']
    const ok: EscalaDia[] = semana.map((data, i) => ({
      id: String(i),
      pessoaId: p.id,
      data,
      tipo: i < 5 ? 'turno' : 'folga',
      status: i < 5 ? 'trabalho' : 'folga',
      turnoInicio: '08:00',
      turnoFim: '17:00',
    }))
    expect(avaliar5x2(p, ok, semana).ok).toBe(true)
    expect(avaliar5x2(p, ok, semana).label).toBe('5/5 · 2 folgas')

    const seis = ok.map((d) => d.data === '2027-08-21' ? { ...d, tipo: 'turno' as const, status: 'trabalho' as const } : d)
    const regra = avaliar5x2(p, seis, semana)
    expect(regra.ok).toBe(false)
    expect(regra.alertas.some((a) => a.includes('Mais de 5') || a.includes('folga padrão'))).toBe(true)
  })

  it('vincula e desvincula o colaborador aos eventos do dia', () => {
    const evento = criarEstadoDemo().solicitacoes.find((s) => s.id === 'sol-12')!
    const ligados = vincularEventoDia(evento, 'eq-11', true)
    expect(ligados).toContain('eq-11')
    const desligados = vincularEventoDia({ ...evento, equipeExecucaoIds: ligados }, 'eq-11', false)
    expect(desligados).not.toContain('eq-11')
  })
})
