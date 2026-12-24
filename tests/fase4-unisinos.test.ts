import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { CHECKLIST_FORMATURA, CHECKLIST_INSCRICAO, progressoChecklist } from '../src/lib/checklists'
import { feriadoEm } from '../src/lib/feriados'
import {
  conflitoAula,
  he100Min,
  horasAMaisMin,
  horarioPadraoBase,
  hsDiariasMin,
  intervaloAutomaticoMin,
  metricasDia2026,
  referenciaHorasMaisMin,
  totalDescansoMin,
} from '../src/lib/jornada'
import { sugerirEquipeExecucao } from '../src/lib/scheduleSuggestion'
import { alertasDoEvento } from '../src/services/alerts'
import type { EscalaDia, Pessoa } from '../src/types'

function pessoa8h(): Pessoa {
  const demo = criarEstadoDemo()
  return { ...demo.pessoas.find((p) => p.apelido === 'Kelly')!, horarioPadrao: horarioPadraoBase('8h') }
}

describe('horas a mais, BH Liberado, HE 100% e descanso 2026', () => {
  it('usa referência 10h em dia útil e 8h no fim de semana; negativo vira 00h00', () => {
    expect(referenciaHorasMaisMin('2027-08-18')).toBe(600)
    expect(referenciaHorasMaisMin('2027-08-21')).toBe(480)
    expect(horasAMaisMin(12 * 60, '2027-08-18')).toBe(120)
    expect(horasAMaisMin(8 * 60, '2027-08-18')).toBe(0)
    expect(horasAMaisMin(9 * 60, '2027-08-21')).toBe(60)
  })

  it('calcula Hs diárias com 4 batidas ou turno corrido menos intervalo', () => {
    expect(hsDiariasMin({ entrada1: '08:00', saida1: '12:00', entrada2: '13:00', saida2: '18:00' }, 60)).toBe(9 * 60)
    expect(hsDiariasMin({ entrada1: '08:00', saida1: '17:00', intervaloMin: 60 }, 60)).toBe(8 * 60)
  })

  it('HE 100% é o que sobra depois do BH Liberado', () => {
    expect(he100Min(120, 60)).toBe(60)
    expect(he100Min(30, 60)).toBe(0)
  })

  it('alerta Total Descanso menor que 11h', () => {
    expect(totalDescansoMin('23:00', '08:00')).toBe(9 * 60)
    expect(totalDescansoMin('22:00', '09:00')).toBe(11 * 60)
    const p = pessoa8h()
    const escala: EscalaDia[] = [
      { id: 'a', pessoaId: p.id, data: '2027-08-17', tipo: 'turno', status: 'trabalho', codigo: 'trabalho', entrada1: '13:00', saida1: '23:00', turnoInicio: '13:00', turnoFim: '23:00' },
      { id: 'b', pessoaId: p.id, data: '2027-08-18', tipo: 'turno', status: 'trabalho', codigo: 'trabalho', entrada1: '08:00', saida1: '17:00', turnoInicio: '08:00', turnoFim: '17:00' },
    ]
    expect(metricasDia2026(p, '2027-08-18', escala).alertaDescanso).toBe(true)
  })

  it('respeita intervalo configurável por colaborador, inclusive 6h com 1h', () => {
    expect(intervaloAutomaticoMin('6h', 6 * 60, 60)).toBe(60)
    const demo = criarEstadoDemo()
    const julia = demo.pessoas.find((p) => p.apelido === 'Julia')!
    expect(julia.horarioPadrao.jornada).toBe('6h')
    expect(julia.horarioPadrao.intervaloMin).toBe(60)
  })
})

describe('feriados por campus, aula na escala e checklists', () => {
  it('aplica feriado só no campus correspondente', () => {
    expect(feriadoEm('2027-02-02', 'POA')?.nome).toMatch(/Navegantes/)
    expect(feriadoEm('2027-02-02', 'SL')).toBeUndefined()
    expect(feriadoEm('2027-07-25', 'SL')?.abrangencia).toBe('SL')
    expect(feriadoEm('2027-07-25', 'POA')).toBeUndefined()
    expect(feriadoEm('2027-12-08', 'SL')?.nome).toMatch(/Conceição/)
    expect(feriadoEm('2027-12-08', 'POA')).toBeUndefined()
    expect(feriadoEm('2027-01-01', 'SL')?.abrangencia).toBe('todos')
  })

  it('alerta aula à noite na sugestão de escala', () => {
    const state = criarEstadoDemo()
    const brunna = state.pessoas.find((p) => p.apelido === 'Brunna')!
    expect(conflitoAula(brunna, '2027-08-16', '19:00', '21:00')).toBe(true)
    const evento = { ...state.solicitacoes.find((s) => s.id === 'sol-21')!, data: '2027-08-16', horaInicio: '19:00', horaFim: '21:30' }
    const sugestoes = sugerirEquipeExecucao({ evento, pessoas: state.pessoas, eventos: state.solicitacoes, escala: state.escala })
    const sug = sugestoes.find((s) => s.pessoa.apelido === 'Brunna')
    expect(sug?.motivos.some((m) => m.includes('Aula'))).toBe(true)
  })

  it('mantém checklists de Inscrição e Formatura com progresso', () => {
    expect(CHECKLIST_INSCRICAO).toHaveLength(9)
    expect(CHECKLIST_FORMATURA).toHaveLength(9)
    expect(progressoChecklist(CHECKLIST_INSCRICAO, { projeto: true, revisao: true })).toBe('2/9')
    const state = criarEstadoDemo()
    const formatura = state.solicitacoes.find((s) => s.id === 'sol-11')!
    expect(formatura.ehFormatura).toBe(true)
    expect(formatura.checklistFormatura?.pre_reserva).toBe(true)
    const inscricao = state.solicitacoes.find((s) => s.id === 'sol-12')!
    expect(inscricao.temInscricao).toBe(true)
  })

  it('alerta atividade de aula e evento confirmado sem operação', () => {
    const state = criarEstadoDemo()
    const aula = state.solicitacoes.find((s) => s.id === 'sol-21')!
    const formatura = state.solicitacoes.find((s) => s.id === 'sol-11')!
    expect(alertasDoEvento(aula, state.solicitacoes, 15, 15).some((a) => a.tipo === 'aula')).toBe(true)
    expect(alertasDoEvento(formatura, state.solicitacoes, 15, 15).some((a) => a.tipo === 'operacao')).toBe(true)
  })
})
