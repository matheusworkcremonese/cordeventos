import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import {
  adicionarRegistroChecklist,
  alternarItemChecklist,
  CHECKLIST_KEY,
  filtrarChecklist,
  lerChecklist,
  type ArmazenamentoChecklist,
} from '../src/lib/checklistEvento'
import { destinoInicialEquipe, navegacaoMobileEquipe } from '../src/lib/navegacaoMobile'

function memoria(): ArmazenamentoChecklist {
  const dados = new Map<string, string>()
  return {
    getItem: (chave) => dados.get(chave) ?? null,
    setItem: (chave, valor) => { dados.set(chave, valor) },
  }
}

describe('checklist e notas de evento', () => {
  it('cria, marca e persiste item no armazenamento', () => {
    const storage = memoria()
    const criado = adicionarRegistroChecklist({
      eventoId: 'sol-12',
      colaboradorId: 'eq-16',
      tipo: 'item',
      texto: 'Levar cabo HDMI 15m',
    }, storage, new Date('2027-08-18T10:00:00Z'))
    const novo = criado.find((item) => item.texto === 'Levar cabo HDMI 15m' && item.id.startsWith('chk-'))
    expect(novo?.concluido).toBe(false)
    const marcado = alternarItemChecklist(novo!.id, storage)
    expect(marcado.find((item) => item.id === novo!.id)?.concluido).toBe(true)
    expect(storage.getItem(CHECKLIST_KEY)).toContain('Levar cabo HDMI 15m')
    expect(lerChecklist(storage).some((item) => item.id === novo!.id && item.concluido)).toBe(true)
  })

  it('filtra por evento específico e pela semana da pessoa', () => {
    const storage = memoria()
    const state = criarEstadoDemo()
    const tecnico = state.pessoas.find((pessoa) => pessoa.id === 'eq-16')!
    const lista = lerChecklist(storage)
    const porEvento = filtrarChecklist(lista, {
      filtro: 'evento',
      eventoId: 'sol-12',
      referencia: '2027-08-18',
      pessoa: tecnico,
      eventos: state.solicitacoes,
    })
    expect(porEvento.every((item) => item.eventoId === 'sol-12')).toBe(true)
    expect(porEvento.length).toBeGreaterThan(0)
    const semana = filtrarChecklist(lista, {
      filtro: 'semana',
      referencia: '2027-08-18',
      pessoa: tecnico,
      eventos: state.solicitacoes,
    })
    expect(semana.some((item) => item.eventoId === 'sol-12')).toBe(true)
    expect(semana.some((item) => item.eventoId === 'sol-06')).toBe(false)
    const meus = filtrarChecklist(lista, {
      filtro: 'meus',
      referencia: '2027-08-18',
      pessoa: tecnico,
      eventos: state.solicitacoes,
    })
    expect(meus.every((item) => item.eventoId === 'sol-12' || item.eventoId === 'sol-22' || item.eventoId === 'sol-06')).toBe(true)
  })
})

describe('atalhos mobile da equipe', () => {
  it('abre em Minha Agenda no celular e mantém 4 atalhos', () => {
    const state = criarEstadoDemo()
    const adriano = state.pessoas.find((pessoa) => pessoa.id === 'eq-adriano')!
    const mobile = navegacaoMobileEquipe(adriano)
    expect(destinoInicialEquipe(390)).toBe('/minha-agenda')
    expect(destinoInicialEquipe(1280)).toBe('/inicio')
    expect(mobile.principais.map((item) => item.label)).toEqual(['Minha Agenda', 'Eventos', 'Checklist'])
    expect(mobile.mais.some((item) => item.label === 'Início (painel completo)')).toBe(true)
    expect(mobile.mais.some((item) => item.label === 'Agenda completa')).toBe(true)
    expect(mobile.mais.some((item) => item.to === '/cadastros')).toBe(true)
  })
})
