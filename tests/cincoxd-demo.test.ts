import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { addDays, startOfWeekMonday } from '../src/lib/dates'
import { avaliar5x2 } from '../src/lib/jornada'

describe('5x2 da semana demo', () => {
  it('lista quem foge da regra na semana de 16/08', () => {
    const state = criarEstadoDemo()
    const semana = startOfWeekMonday('2027-08-18')
    const dias = Array.from({ length: 7 }, (_, i) => addDays(semana, i))
    const alertas = state.pessoas
      .filter((p) => ['produtor', 'tecnico', 'responsavel_escala', 'coordenador'].includes(p.papel))
      .map((p) => ({ nome: p.apelido, ...avaliar5x2(p, state.escala, dias) }))
      .filter((x) => !x.ok)
    expect(alertas.some((a) => a.nome === 'Jonas')).toBe(true)
    expect(alertas.find((a) => a.nome === 'Kelly')?.ok ?? true).toBe(true)
  })
})
