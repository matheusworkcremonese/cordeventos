import type { Pessoa } from '../types'

export const WIDGETS_HOME = [
  'minha_escala',
  'proximos_eventos_operacao',
  'meus_eventos_produtor',
  'pendencias_informativos',
  'fila_aguardando_produtor',
  'escala_proxima_semana',
  'alertas_operacionais',
  'lembretes_gestao',
  'resumo_indicadores',
  'fila_fluxo_produtor',
] as const

export type WidgetHome = (typeof WIDGETS_HOME)[number]

export const WIDGET_HOME_LABEL: Record<WidgetHome, string> = {
  minha_escala: 'Minha escala da semana',
  proximos_eventos_operacao: 'Próximos eventos em operação',
  meus_eventos_produtor: 'Meus eventos como Produtor(a)',
  pendencias_informativos: 'Pendências de informativos',
  fila_aguardando_produtor: 'Aguardando Produtor(a)',
  escala_proxima_semana: 'Próxima semana sem operação',
  alertas_operacionais: 'Alertas operacionais',
  lembretes_gestao: 'Lembretes de gestão',
  resumo_indicadores: 'Resumo e indicadores',
  fila_fluxo_produtor: 'Fila / Fluxo',
}

export type ColunasHome = 1 | 2 | 3 | 4
export type TamanhoWidget = 'normal' | 'largo'

export interface HomeLayoutSalvo {
  ordem: WidgetHome[]
  ocultos: WidgetHome[]
  colunas: ColunasHome
  larguras: Partial<Record<WidgetHome, TamanhoWidget>>
}

export interface HomeStorage {
  getItem(chave: string): string | null
  setItem(chave: string, valor: string): void
  removeItem(chave: string): void
}

const DIRECAO_IDS = new Set(['eq-gustavo', 'eq-catia'])
const COORDENACAO_IDS = new Set(['eq-adriano', 'eq-17', 'eq-06'])

export function chaveHome(pessoaId: string): string {
  return `cordeventos-v2-home-${pessoaId}`
}

export function widgetsPadrao(pessoa: Pessoa): WidgetHome[] {
  if (DIRECAO_IDS.has(pessoa.id) || pessoa.perfilPlanner === 'Diretor' || pessoa.perfilPlanner === 'Gestora') {
    return ['resumo_indicadores', 'lembretes_gestao', 'alertas_operacionais', 'fila_aguardando_produtor']
  }
  if (COORDENACAO_IDS.has(pessoa.id) || pessoa.papel === 'coordenador' || pessoa.papel === 'responsavel_escala') {
    return ['fila_aguardando_produtor', 'escala_proxima_semana', 'alertas_operacionais', 'lembretes_gestao']
  }
  if (pessoa.papel === 'tecnico') {
    return ['minha_escala', 'proximos_eventos_operacao', 'alertas_operacionais']
  }
  if (pessoa.papel === 'produtor') {
    return ['fila_fluxo_produtor', 'meus_eventos_produtor', 'pendencias_informativos', 'minha_escala', 'alertas_operacionais']
  }
  return ['alertas_operacionais']
}

export function colunasPadrao(quantidadeVisivel: number): ColunasHome {
  if (quantidadeVisivel <= 2 || quantidadeVisivel === 4) return 2
  return 3
}

export function layoutPadrao(pessoa: Pessoa): HomeLayoutSalvo {
  const visiveis = widgetsPadrao(pessoa)
  const resto = WIDGETS_HOME.filter((id) => !visiveis.includes(id))
  return { ordem: [...visiveis, ...resto], ocultos: [...resto], colunas: colunasPadrao(visiveis.length), larguras: {} }
}

export function widgetsVisiveis(layout: HomeLayoutSalvo): WidgetHome[] {
  return layout.ordem.filter((id) => !layout.ocultos.includes(id))
}

function storagePadrao(): HomeStorage | null {
  if (typeof localStorage === 'undefined') return null
  return localStorage
}

function ehWidget(valor: string): valor is WidgetHome {
  return (WIDGETS_HOME as readonly string[]).includes(valor)
}

function ehColunas(valor: unknown): valor is ColunasHome {
  return valor === 1 || valor === 2 || valor === 3 || valor === 4
}

export function normalizarLayout(bruto: Partial<HomeLayoutSalvo> | null, pessoa: Pessoa): HomeLayoutSalvo {
  const padrao = layoutPadrao(pessoa)
  if (!bruto?.ordem?.length) return padrao
  const ordem = bruto.ordem.filter(ehWidget)
  for (const id of WIDGETS_HOME) {
    if (!ordem.includes(id)) ordem.push(id)
  }
  const ocultos = (bruto.ocultos ?? []).filter(ehWidget)
  const larguras: Partial<Record<WidgetHome, TamanhoWidget>> = {}
  for (const [chave, tamanho] of Object.entries(bruto.larguras ?? {})) {
    if (ehWidget(chave) && (tamanho === 'normal' || tamanho === 'largo')) larguras[chave] = tamanho
  }
  const visiveis = ordem.filter((id) => !ocultos.includes(id)).length
  return {
    ordem,
    ocultos,
    colunas: ehColunas(bruto.colunas) ? bruto.colunas : colunasPadrao(visiveis),
    larguras,
  }
}

export function definirColunas(layout: HomeLayoutSalvo, colunas: ColunasHome): HomeLayoutSalvo {
  return { ...layout, colunas }
}

export function definirTamanhoWidget(layout: HomeLayoutSalvo, widget: WidgetHome, tamanho: TamanhoWidget): HomeLayoutSalvo {
  return { ...layout, larguras: { ...layout.larguras, [widget]: tamanho } }
}

export function carregarLayoutHome(pessoa: Pessoa, storage: HomeStorage | null = storagePadrao()): HomeLayoutSalvo {
  if (!storage) return layoutPadrao(pessoa)
  try {
    const raw = storage.getItem(chaveHome(pessoa.id))
    if (!raw) return layoutPadrao(pessoa)
    return normalizarLayout(JSON.parse(raw) as Partial<HomeLayoutSalvo>, pessoa)
  } catch {
    return layoutPadrao(pessoa)
  }
}

export function salvarLayoutHome(pessoaId: string, layout: HomeLayoutSalvo, storage: HomeStorage | null = storagePadrao()): void {
  storage?.setItem(chaveHome(pessoaId), JSON.stringify(layout))
}

export function restaurarLayoutHome(pessoa: Pessoa, storage: HomeStorage | null = storagePadrao()): HomeLayoutSalvo {
  storage?.removeItem(chaveHome(pessoa.id))
  return layoutPadrao(pessoa)
}

export function alternarWidget(layout: HomeLayoutSalvo, widget: WidgetHome): HomeLayoutSalvo {
  const ocultos = layout.ocultos.includes(widget)
    ? layout.ocultos.filter((id) => id !== widget)
    : [...layout.ocultos, widget]
  return { ...layout, ocultos }
}

export function moverWidget(layout: HomeLayoutSalvo, widget: WidgetHome, direcao: -1 | 1): HomeLayoutSalvo {
  const ordem = [...layout.ordem]
  const idx = ordem.indexOf(widget)
  const destino = idx + direcao
  if (idx < 0 || destino < 0 || destino >= ordem.length) return layout
  const atual = ordem[idx]
  ordem[idx] = ordem[destino]
  ordem[destino] = atual
  return { ...layout, ordem }
}

export function layoutPersonalizado(pessoa: Pessoa, storage: HomeStorage | null = storagePadrao()): boolean {
  return Boolean(storage?.getItem(chaveHome(pessoa.id)))
}
