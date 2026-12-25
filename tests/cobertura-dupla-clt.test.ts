import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { calcularCoberturaDupla, janelaCoberturaDupla } from '../src/lib/coberturaDupla'
import { formatHorasPlanilha } from '../src/lib/jornada'
import { horarioPadraoBase } from '../src/lib/jornada'
import type { Pessoa } from '../src/types'

function comJornada(pessoa: Pessoa, jornada: '8h' | '6h', intervaloMin: number): Pessoa {
  const base = horarioPadraoBase(jornada)
  return {
    ...pessoa,
    horarioPadrao: {
      ...pessoa.horarioPadrao,
      jornada,
      cargaDiariaMin: jornada === '8h' ? 480 : 360,
      intervaloMin,
      dias: base.dias,
    },
  }
}

describe('cobertura em dupla com teto CLT', () => {
  it('divide 08:00–22:00 entre Matheus e Rafael com 8h00 e zero hora extra', () => {
    const state = criarEstadoDemo()
    const matheus = comJornada(state.pessoas.find((pessoa) => pessoa.id === 'eq-16')!, '8h', 60)
    const rafael = comJornada(state.pessoas.find((pessoa) => pessoa.id === 'eq-18')!, '8h', 60)
    const janela = janelaCoberturaDupla({
      entrada1: '08:00',
      saidaFinal: '22:00',
      eventos: [{ horaInicio: '20:00', horaFim: '22:00' }],
    })
    expect(janela).toEqual({ inicio: '08:00', fim: '22:00' })

    const resultado = calcularCoberturaDupla({
      primeiro: matheus,
      segundo: rafael,
      janelaInicio: janela.inicio,
      janelaFim: janela.fim,
      eventos: [{ horaInicio: '20:00', horaFim: '22:00' }],
    })

    expect(resultado.primeiro).toMatchObject({
      entrada1: '08:00',
      saida1: '12:00',
      entrada2: '13:00',
      saida2: '17:00',
    })
    expect(resultado.segundo).toMatchObject({
      entrada1: '13:00',
      saida1: '17:00',
      entrada2: '18:00',
      saida2: '22:00',
    })
    expect(formatHorasPlanilha(resultado.primeiro.hsDiariasMin)).toBe('08h00')
    expect(formatHorasPlanilha(resultado.segundo.hsDiariasMin)).toBe('08h00')
    expect(resultado.primeiro.extraMin).toBe(0)
    expect(resultado.segundo.extraMin).toBe(0)
    expect(resultado.precisaTerceiroApoio).toBe(false)
    expect(resultado.resumo).toContain('Matheus: 08:00–12:00 · 13:00–17:00 (08h00)')
    expect(resultado.resumo).toContain('Rafael: 13:00–17:00 · 18:00–22:00 (08h00)')
  })

  it('respeita turno 6h + 15 min para os dois colaboradores', () => {
    const state = criarEstadoDemo()
    const primeira = comJornada(state.pessoas.find((pessoa) => pessoa.apelido === 'Marcus')!, '6h', 15)
    const segunda = comJornada(state.pessoas.find((pessoa) => pessoa.apelido === 'Arthur')!, '6h', 15)
    const resultado = calcularCoberturaDupla({
      primeiro: primeira,
      segundo: segunda,
      janelaInicio: '08:00',
      janelaFim: '18:00',
      eventos: [{ horaInicio: '14:00', horaFim: '18:00' }],
    })

    expect(resultado.primeiro.intervaloMin).toBe(15)
    expect(resultado.segundo.intervaloMin).toBe(15)
    expect(resultado.primeiro.hsDiariasMin).toBeLessThanOrEqual(360)
    expect(resultado.segundo.hsDiariasMin).toBeLessThanOrEqual(360)
    expect(resultado.primeiro.extraMin).toBe(0)
    expect(resultado.segundo.extraMin).toBe(0)
    expect(resultado.primeiro.entrada1).toBe('08:00')
    expect(resultado.segundo.saida2).toBe('18:00')
    expect(resultado.precisaTerceiroApoio).toBe(false)
  })

  it('usa no máximo +2h extras e avisa 3º apoio quando a janela ainda não cabe', () => {
    const state = criarEstadoDemo()
    const matheus = comJornada(state.pessoas.find((pessoa) => pessoa.id === 'eq-16')!, '8h', 60)
    const rafael = comJornada(state.pessoas.find((pessoa) => pessoa.id === 'eq-18')!, '8h', 60)

    const comExtra = calcularCoberturaDupla({
      primeiro: matheus,
      segundo: rafael,
      janelaInicio: '05:00',
      janelaFim: '23:30',
      eventos: [{ horaInicio: '05:00', horaFim: '23:30' }],
    })
    expect(comExtra.primeiro.hsDiariasMin).toBeGreaterThan(480)
    expect(comExtra.segundo.hsDiariasMin).toBeGreaterThan(480)
    expect(comExtra.primeiro.hsDiariasMin).toBeLessThanOrEqual(600)
    expect(comExtra.segundo.hsDiariasMin).toBeLessThanOrEqual(600)
    expect(comExtra.primeiro.extraMin).toBeLessThanOrEqual(120)
    expect(comExtra.segundo.extraMin).toBeLessThanOrEqual(120)
    expect(comExtra.precisaTerceiroApoio).toBe(false)

    const estouro = calcularCoberturaDupla({
      primeiro: matheus,
      segundo: rafael,
      janelaInicio: '01:00',
      janelaFim: '23:30',
      eventos: [{ horaInicio: '01:00', horaFim: '23:30' }],
    })
    expect(estouro.primeiro.hsDiariasMin).toBeLessThanOrEqual(600)
    expect(estouro.segundo.hsDiariasMin).toBeLessThanOrEqual(600)
    expect(estouro.primeiro.extraMin).toBeLessThanOrEqual(120)
    expect(estouro.segundo.extraMin).toBeLessThanOrEqual(120)
    expect(estouro.precisaTerceiroApoio).toBe(true)
    expect(estouro.aviso).toMatch(/3º apoio ou freelancer/)
  })
})
