import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { sugerirEquipeExecucao } from '../src/lib/scheduleSuggestion'

describe('sugestão de escala com carga contínua', () => {
  const state = criarEstadoDemo()
  const evento = state.solicitacoes.find((s) => s.id === 'sol-12')!

  it('não recomenda automaticamente: apenas ordena e explica', () => {
    const sugestoes = sugerirEquipeExecucao({
      evento,
      pessoas: state.pessoas,
      eventos: state.solicitacoes,
      escala: state.escala,
    })
    expect(sugestoes.length).toBeGreaterThan(3)
    expect(sugestoes[0].motivos.length).toBeGreaterThan(0)
  })

  it('marca produtora da formatura com carga alta mesmo sem evento no dia da mesa-redonda', () => {
    const sugestoes = sugerirEquipeExecucao({
      evento,
      pessoas: state.pessoas,
      eventos: state.solicitacoes,
      escala: state.escala,
    })
    const rafaela = sugestoes.find((s) => s.pessoa.apelido === 'Rafaela')
    expect(rafaela).toBeTruthy()
    expect(rafaela!.motivos.some((m) => m.includes('Carga alta') && m.includes('Formatura'))).toBe(true)
    expect(rafaela!.cargasContinuas.length).toBeGreaterThan(0)
  })

  it('respeita folga e férias', () => {
    const sugestoes = sugerirEquipeExecucao({
      evento,
      pessoas: state.pessoas,
      eventos: state.solicitacoes,
      escala: state.escala,
    })
    const brunna = sugestoes.find((s) => s.pessoa.apelido === 'Brunna')
    const rafael = sugestoes.find((s) => s.pessoa.apelido === 'Rafael')
    expect(brunna?.disponivel).toBe(false)
    expect(brunna?.motivos.some((m) => m.toLowerCase().includes('folga'))).toBe(true)
    expect(rafael?.disponivel).toBe(false)
    expect(rafael?.motivos.some((m) => m.toLowerCase().includes('férias') || m.toLowerCase().includes('ferias'))).toBe(true)
  })
})
