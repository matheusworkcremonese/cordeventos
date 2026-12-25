import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { jornadaExcedeCargaPadrao, precisaSugerirColega, sugerirSegundoColaborador } from '../src/lib/escalaCobertura'
import { jornadaPelosEventos } from '../src/lib/escalaHorario'
import { formatHorasPlanilha, hsDiariasMin } from '../src/lib/jornada'

describe('sugestão de colega quando a jornada resultante excede a carga', () => {
  it('estica o turno do Matheus para 08:00–22:00, marca 13h00 e sugere o Rafael com ação de cobertura', () => {
    const state = criarEstadoDemo()
    const matheus = state.pessoas.find((pessoa) => pessoa.id === 'eq-16')!
    const rafael = state.pessoas.find((pessoa) => pessoa.id === 'eq-18')!
    const evento = {
      ...state.solicitacoes.find((item) => item.id === 'sol-22')!,
      localNome: 'Anfiteatro Padre Werner',
      horaInicio: '20:00',
      horaFim: '22:00',
      equipeExecucaoIds: [matheus.id],
    }
    expect(evento.horaInicio).toBe('20:00')
    expect(evento.horaFim).toBe('22:00')
    expect(evento.localNome).toBe('Anfiteatro Padre Werner')
    expect(evento.equipeExecucaoIds).toContain(matheus.id)

    const jornada = jornadaPelosEventos(
      matheus,
      '2027-08-19',
      [evento],
      state.escala,
      { entrada1: '08:00' },
    )
    expect(jornada?.entrada1).toBe('08:00')
    expect(jornada?.saida2).toBe('22:00')
    const hs = hsDiariasMin({
      entrada1: jornada!.entrada1,
      saida1: jornada!.saida1,
      entrada2: jornada!.entrada2,
      saida2: jornada!.saida2,
      intervaloMin: jornada!.intervaloMin,
    }, matheus.horarioPadrao.intervaloMin)
    expect(formatHorasPlanilha(hs)).toBe('13h00')
    expect(jornadaExcedeCargaPadrao(hs, matheus.horarioPadrao.cargaDiariaMin)).toBe(true)
    expect(precisaSugerirColega({
      hsDiariasMin: hs,
      cargaDiariaMin: matheus.horarioPadrao.cargaDiariaMin,
      eventoLongo: false,
      horaExtra: Boolean(jornada?.horaExtra),
      orientacaoIntervalo: false,
    })).toBe(true)

    const segundo = sugerirSegundoColaborador({
      pessoa: matheus,
      data: '2027-08-19',
      pessoas: state.pessoas,
      escala: state.escala,
      eventos: state.solicitacoes,
    })
    expect(segundo?.id).toBe(rafael.id)
    expect(segundo?.apelido).toBe('Rafael')
    expect(segundo?.papel).toBe('tecnico')
    expect(segundo?.campus).toBe('SL')
  })
})
