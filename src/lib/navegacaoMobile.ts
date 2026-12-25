import { navDaPessoa } from './acesso'
import { podeCriarEventoDireto } from './visibilidade'
import type { Pessoa } from '../types'

export interface ItemNavMobile {
  to: string
  label: string
}

export const ATALHOS_MOBILE: ItemNavMobile[] = [
  { to: '/minha-agenda', label: 'Minha Agenda' },
  { to: '/eventos', label: 'Eventos' },
  { to: '/checklist', label: 'Checklist' },
]

export function navegacaoMobileEquipe(pessoa: Pessoa): { principais: ItemNavMobile[]; mais: ItemNavMobile[] } {
  const nav = navDaPessoa(pessoa)
  const rotulos: Record<string, string> = {
    '/inicio': 'Início (painel completo)',
    '/agenda': 'Agenda completa',
    '/escala': 'Escala completa',
  }
  const mais = nav
    .filter((item) => item.to !== '/inicio' && item.to !== '/agenda' && item.to !== '/escala')
    .map((item) => ({ to: item.to, label: item.label }))
  const completas = ['/inicio', '/agenda', '/escala']
    .filter((rota) => nav.some((item) => item.to === rota))
    .map((rota) => ({ to: rota, label: rotulos[rota] }))
  const itens = [...completas, ...mais]
  if (podeCriarEventoDireto(pessoa)) itens.push({ to: '/novo-evento', label: '+ Novo Evento' })
  return { principais: ATALHOS_MOBILE, mais: itens }
}

export function destinoInicialEquipe(largura: number): string {
  return largura <= 768 ? '/minha-agenda' : '/inicio'
}
