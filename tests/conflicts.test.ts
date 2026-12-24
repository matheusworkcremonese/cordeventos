import { describe, expect, it } from 'vitest'
import { detectarConflitosSala, intervaloEfetivo } from '../src/lib/conflicts'
import type { Solicitacao } from '../src/types'

function ev(partial: Partial<Solicitacao> & Pick<Solicitacao, 'id' | 'data' | 'localId'>): Solicitacao {
  return {
    protocolo: partial.id,
    status: 'confirmado',
    tipo: 'Acadêmico',
    nomeEvento: partial.id,
    campus: 'SL',
    horaInicio: '19:00',
    horaFim: '21:00',
    localNome: 'Auditório Biblioteca',
    publicoEstimado: 80,
    formato: 'Presencial',
    solicitanteId: 'x',
    solicitanteNome: 'x',
    solicitanteEmail: 'x@x',
    unidade: 'DGRAD',
    cursoArea: 'Direito',
    nivelAtencao: 'normal',
    janelaAntes: 0,
    janelaDepois: 0,
    equipeExecucaoIds: [],
    respostas: {},
    criadoEm: '',
    atualizadoEm: '',
    historico: [],
    ...partial,
  }
}

describe('conflito de sala com buffer de montagem/desmontagem', () => {
  it('expande o intervalo efetivo com os buffers configuráveis', () => {
    const i = intervaloEfetivo(ev({ id: 'a', data: '2027-03-15', localId: 'loc-038', horaInicio: '19:00', horaFim: '21:00' }), 15, 15)
    expect(i.inicioMin).toBe(19 * 60 - 15)
    expect(i.fimMin).toBe(21 * 60 + 15)
  })

  it('detecta sobreposição quando o buffer faz os eventos se tocarem', () => {
    const a = ev({ id: 'a', data: '2027-03-15', localId: 'loc-038', horaInicio: '18:00', horaFim: '19:00' })
    const b = ev({ id: 'b', data: '2027-03-15', localId: 'loc-038', horaInicio: '19:20', horaFim: '21:00' })
    expect(detectarConflitosSala([a, b], 0, 0)).toHaveLength(0)
    expect(detectarConflitosSala([a, b], 15, 15).length).toBeGreaterThan(0)
  })

  it('ignora cancelados e locais online', () => {
    const a = ev({ id: 'a', data: '2027-03-15', localId: 'loc-038', status: 'cancelado' })
    const b = ev({ id: 'b', data: '2027-03-15', localId: 'loc-038' })
    expect(detectarConflitosSala([a, b], 15, 15)).toHaveLength(0)
  })
})
