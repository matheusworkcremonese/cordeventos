import type { Pessoa, Solicitacao } from '../types'

export type FiltroCampus = '' | 'SL' | 'POA'

const DIRECAO_IDS = new Set(['eq-gustavo', 'eq-catia', 'eq-adriano'])

export function campusPadraoDaPessoa(pessoa: Pessoa): FiltroCampus {
  if (DIRECAO_IDS.has(pessoa.id) || pessoa.campus === 'Ambos') return ''
  if (pessoa.campus === 'SL' || pessoa.campus === 'POA') return pessoa.campus
  return ''
}

export function eventoNoCampus(evento: Pick<Solicitacao, 'campus'>, filtro: FiltroCampus): boolean {
  if (!filtro) return true
  return evento.campus === filtro
}

export function pessoaNoCampus(pessoa: Pick<Pessoa, 'campus'>, filtro: FiltroCampus): boolean {
  if (!filtro) return true
  return pessoa.campus === filtro || pessoa.campus === 'Ambos'
}
