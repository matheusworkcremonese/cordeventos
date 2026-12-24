import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { navDaPessoa, podeAcessarRota } from '../src/lib/acesso'
import {
  alternarWidget,
  carregarLayoutHome,
  layoutPadrao,
  moverWidget,
  restaurarLayoutHome,
  salvarLayoutHome,
  widgetsPadrao,
  widgetsVisiveis,
  type HomeStorage,
} from '../src/lib/homeLayout'
import { eventosOperacao, minhaEscalaSemana } from '../src/lib/homeDados'

function memoria(): HomeStorage {
  const mapa = new Map<string, string>()
  return {
    getItem: (chave) => mapa.get(chave) ?? null,
    setItem: (chave, valor) => { mapa.set(chave, valor) },
    removeItem: (chave) => { mapa.delete(chave) },
  }
}

describe('layout padrão da Home por cargo', () => {
  it('define os widgets de Técnico, Produtor, Coordenação/Escala e Direção', () => {
    const state = criarEstadoDemo()
    const tecnico = state.pessoas.find((p) => p.id === 'eq-16')!
    const produtor = state.pessoas.find((p) => p.apelido === 'Kelly')!
    const adriano = state.pessoas.find((p) => p.id === 'eq-adriano')!
    const pamella = state.pessoas.find((p) => p.id === 'eq-17')!
    const claiton = state.pessoas.find((p) => p.id === 'eq-06')!
    const gustavo = state.pessoas.find((p) => p.id === 'eq-gustavo')!
    const catia = state.pessoas.find((p) => p.id === 'eq-catia')!

    expect(widgetsPadrao(tecnico)).toEqual(['minha_escala', 'proximos_eventos_operacao', 'alertas_operacionais'])
    expect(widgetsPadrao(produtor)).toEqual(['fila_fluxo_produtor', 'meus_eventos_produtor', 'pendencias_informativos', 'minha_escala', 'alertas_operacionais'])
    expect(widgetsPadrao(adriano)).toEqual(['fila_aguardando_produtor', 'escala_proxima_semana', 'alertas_operacionais', 'lembretes_gestao'])
    expect(widgetsPadrao(pamella)).toEqual(widgetsPadrao(adriano))
    expect(widgetsPadrao(claiton)).toEqual(widgetsPadrao(adriano))
    expect(widgetsPadrao(gustavo)).toEqual(['resumo_indicadores', 'lembretes_gestao', 'alertas_operacionais', 'fila_aguardando_produtor'])
    expect(widgetsPadrao(catia)).toEqual(widgetsPadrao(gustavo))
    expect(navDaPessoa(tecnico)[0]).toEqual({ to: '/inicio', label: 'Início' })
    expect(podeAcessarRota(tecnico, '/inicio')).toBe(true)
    expect(minhaEscalaSemana(tecnico, state).dias).toHaveLength(7)
    expect(eventosOperacao(tecnico, state.solicitacoes).some((evento) => evento.id === 'sol-12')).toBe(true)
  })
})

describe('personalização da Home', () => {
  it('oculta, reordena, persiste e restaura o padrão do cargo', () => {
    const state = criarEstadoDemo()
    const tecnico = state.pessoas.find((p) => p.id === 'eq-16')!
    const storage = memoria()
    const padrao = layoutPadrao(tecnico)
    expect(widgetsVisiveis(padrao)).toEqual(['minha_escala', 'proximos_eventos_operacao', 'alertas_operacionais'])

    const oculto = alternarWidget(padrao, 'alertas_operacionais')
    const reordenado = moverWidget(oculto, 'proximos_eventos_operacao', -1)
    salvarLayoutHome(tecnico.id, reordenado, storage)

    const carregado = carregarLayoutHome(tecnico, storage)
    expect(widgetsVisiveis(carregado)).toEqual(['proximos_eventos_operacao', 'minha_escala'])
    expect(carregado.ocultos).toContain('alertas_operacionais')

    const restaurado = restaurarLayoutHome(tecnico, storage)
    expect(widgetsVisiveis(restaurado)).toEqual(widgetsPadrao(tecnico))
    expect(restaurado.colunas).toBe(3)
    expect(restaurado.larguras).toEqual({})
    expect(storage.getItem(`cordeventos-v2-home-${tecnico.id}`)).toBeNull()
  })
})

describe('isolamento visual das portas do solicitante', () => {
  it('mantém o solicitante interno só em Solicitar e Meus pedidos, sem Início da equipe', () => {
    const state = criarEstadoDemo()
    const solicitante = state.pessoas.find((p) => p.id === 'eq-sol')!
    expect(navDaPessoa(solicitante).map((item) => item.to)).toEqual(['/solicitar', '/meus-pedidos'])
    expect(podeAcessarRota(solicitante, '/inicio')).toBe(false)
    expect(podeAcessarRota(solicitante, '/fila')).toBe(false)
    expect(podeAcessarRota(solicitante, '/cadastros')).toBe(false)
    expect(podeAcessarRota(solicitante, '/solicitar')).toBe(true)
    expect(podeAcessarRota(solicitante, '/externo')).toBe(true)
  })
})
