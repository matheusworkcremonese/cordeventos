import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import {
  expirarSessaoIntranet,
  lerRascunho,
  MFA_DEMO,
  reconectarIntranetMfa,
  salvarRascunho,
  type Armazenamento,
} from '../src/lib/intranetSession'
import { navegacaoMobileEquipe } from '../src/lib/navegacaoMobile'

function memoria(): Armazenamento {
  const dados = new Map<string, string>()
  return {
    getItem: (chave) => dados.get(chave) ?? null,
    setItem: (chave, valor) => { dados.set(chave, valor) },
    removeItem: (chave) => { dados.delete(chave) },
  }
}

describe('rascunho e sessão Intranet + MFA', () => {
  it('salva e restaura o rascunho com rota e horário', () => {
    const storage = memoria()
    const salvo = salvarRascunho('solicitar', '/solicitar', { nomeEvento: 'Aula Magna', etapa: 2 }, storage, new Date('2027-08-18T12:00:00Z'))
    expect(salvo?.rota).toBe('/solicitar')
    expect(salvo?.salvoEm).toBe('2027-08-18T12:00:00.000Z')
    expect(lerRascunho('solicitar', storage)?.dados).toEqual({ nomeEvento: 'Aula Magna', etapa: 2 })
  })

  it('expira a sessão e a reconexão MFA preserva rota e dados', () => {
    const storage = memoria()
    salvarRascunho('solicitar', '/solicitar', { nomeEvento: 'Formatura Direito' }, storage)
    const expirada = expirarSessaoIntranet('/solicitar', storage)
    expect(expirada.expirada).toBe(true)
    expect(expirada.rascunhoSalvo).toBe(true)
    expect(reconectarIntranetMfa('000000', storage).ok).toBe(false)
    const volta = reconectarIntranetMfa(MFA_DEMO, storage)
    expect(volta.ok).toBe(true)
    expect(volta.rota).toBe('/solicitar')
    expect(volta.rascunho?.dados).toEqual({ nomeEvento: 'Formatura Direito' })
  })
})

describe('guias mobile por cargo', () => {
  it('mostra os 4 atalhos fixos e deixa Locais do técnico em Mais', () => {
    const state = criarEstadoDemo()
    const tecnico = state.pessoas.find((pessoa) => pessoa.id === 'eq-16')!
    const mobile = navegacaoMobileEquipe(tecnico)
    expect(mobile.principais.map((item) => item.label)).toEqual(['Minha Agenda', 'Eventos', 'Checklist'])
    expect(mobile.mais.some((item) => item.to === '/locais')).toBe(true)
    expect(mobile.mais.some((item) => item.to === '/fila')).toBe(false)
    expect(mobile.mais.some((item) => item.to === '/cadastros')).toBe(false)
  })

  it('libera Gestão e Novo Evento no menu Mais da coordenação', () => {
    const state = criarEstadoDemo()
    const adriano = state.pessoas.find((pessoa) => pessoa.id === 'eq-adriano')!
    const mobile = navegacaoMobileEquipe(adriano)
    expect(mobile.principais.map((item) => item.to)).toEqual(['/minha-agenda', '/eventos', '/checklist'])
    expect(mobile.mais.some((item) => item.to === '/cadastros')).toBe(true)
    expect(mobile.mais.some((item) => item.to === '/novo-evento')).toBe(true)
    expect(mobile.mais.some((item) => item.to === '/fila')).toBe(true)
    expect(mobile.mais.some((item) => item.label === 'Escala completa')).toBe(true)
  })
})
