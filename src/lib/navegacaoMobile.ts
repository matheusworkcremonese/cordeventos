import { navDaPessoa } from './acesso'
import { podeCriarEventoDireto } from './visibilidade'
import type { Pessoa } from '../types'

export interface ItemNavMobile {
  to: string
  label: string
}

const PRINCIPAIS = ['/inicio', '/agenda', '/escala', '/locais']

export function navegacaoMobileEquipe(pessoa: Pessoa): { principais: ItemNavMobile[]; mais: ItemNavMobile[] } {
  const nav = navDaPessoa(pessoa)
  const principais = PRINCIPAIS
    .map((rota) => nav.find((item) => item.to === rota))
    .filter((item): item is ItemNavMobile => Boolean(item))
  const mais = nav.filter((item) => !PRINCIPAIS.includes(item.to))
  if (podeCriarEventoDireto(pessoa)) mais.unshift({ to: '/novo-evento', label: '+ Novo Evento' })
  return { principais, mais }
}
