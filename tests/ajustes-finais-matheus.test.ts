import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { detectarConflitosSala, eventoConflitaCom } from '../src/lib/conflicts'
import { aplicarAlocacaoEquipe, aplicarRemocaoEquipe, pessoasAlocadas } from '../src/lib/equipeEvento'
import { htmlFormandosPdf } from '../src/lib/formandosPdf'
import { eventosDoDia } from '../src/lib/jornada'
import type { FormandoFormatura, Solicitacao } from '../src/types'

const formandos: FormandoFormatura[] = [
  { id: 'f2', nome: 'Bruno Henrique Alves', turma: 'Direito B', musica: 'Hino da formatura', status: 'Presente' },
  { id: 'f1', nome: 'Ana Clara Mendes', turma: 'Direito A', musica: 'Tema da turma', status: 'Pendente' },
  { id: 'f4', nome: 'Diego Martins', turma: 'Direito B', musica: 'Marcha acadêmica', status: 'Pendente' },
  { id: 'f3', nome: 'Camila Rocha', turma: 'Direito A', musica: 'Canção do curso', status: 'Cancelado' },
]

function nomesNoPdf(html: string): string[] {
  return [...html.matchAll(/<tr[^>]*>\s*<td>([^<]+)<\/td>/g)].map((item) => item[1])
}

describe('PDF dos formandos', () => {
  const evento = {
    nomeEvento: 'Formatura Escola de Direito 2027/1',
    data: '2027-08-20',
    localNome: 'Anfiteatro Padre Werner',
    campus: 'SL' as const,
    protocolo: 'CE-2027-0011',
  }

  it('exporta cabeçalho, totais e a ordem por nome', () => {
    const html = htmlFormandosPdf(evento, formandos, 'nome')
    expect(html).toContain('Formatura Escola de Direito 2027/1')
    expect(html).toContain('20/08/2027')
    expect(html).toContain('Anfiteatro Padre Werner')
    expect(html).toContain('Presente 1')
    expect(html).toContain('Cancelado 1')
    expect(html).toContain('Pendente 2')
    expect(html).toContain('Por Nome (A–Z)')
    expect(html).toContain('<th>Nome</th><th>Turma</th><th>Música</th><th>Status</th>')
    expect(nomesNoPdf(html)).toEqual([
      'Ana Clara Mendes',
      'Bruno Henrique Alves',
      'Camila Rocha',
      'Diego Martins',
    ])
  })

  it('respeita a ordenação por turma e por turma + nome', () => {
    expect(nomesNoPdf(htmlFormandosPdf(evento, formandos, 'turma'))).toEqual([
      'Ana Clara Mendes',
      'Camila Rocha',
      'Bruno Henrique Alves',
      'Diego Martins',
    ])
    expect(htmlFormandosPdf(evento, formandos, 'turma')).toContain('Por Turma')
    expect(nomesNoPdf(htmlFormandosPdf(evento, formandos, 'turma_nome'))).toEqual([
      'Ana Clara Mendes',
      'Camila Rocha',
      'Bruno Henrique Alves',
      'Diego Martins',
    ])
    expect(htmlFormandosPdf(evento, formandos, 'turma_nome')).toContain('Por Turma + Nome')
  })
})

describe('eventos cancelados na agenda', () => {
  it('mantém o cancelado visível na agenda e fora da escala operacional', () => {
    const state = criarEstadoDemo()
    const cancelado = state.solicitacoes.find((item) => item.id === 'sol-10')!
    expect(cancelado.status).toBe('cancelado')
    expect(eventosDoDia(cancelado.data, state.solicitacoes).some((item) => item.id === 'sol-10')).toBe(false)
    expect(eventosDoDia(cancelado.data, state.solicitacoes, { incluirCancelados: true }).some((item) => item.id === 'sol-10')).toBe(true)
  })

  it('não conta cancelado como conflito de horário ou local', () => {
    const state = criarEstadoDemo()
    const cancelado = state.solicitacoes.find((item) => item.id === 'sol-10')!
    const novo: Solicitacao = {
      ...cancelado,
      id: 'sol-novo',
      status: 'confirmado',
      nomeEvento: 'Nova reunião no mesmo horário',
    }
    expect(detectarConflitosSala([cancelado, novo], 15, 15)).toHaveLength(0)
    expect(eventoConflitaCom(novo, [cancelado], 15, 15)).toHaveLength(0)
  })
})

describe('equipe alocada no evento', () => {
  it('aloca e remove produtor e técnico sem perder o outro papel', () => {
    const state = criarEstadoDemo()
    const evento = state.solicitacoes.find((item) => item.id === 'sol-04')!
    const kelly = state.pessoas.find((item) => item.apelido === 'Kelly')!
    const rafaela = state.pessoas.find((item) => item.apelido === 'Rafaela')!
    const matheus = state.pessoas.find((item) => item.apelido === 'Matheus')!

    const comKelly = { ...evento, ...aplicarAlocacaoEquipe(evento, kelly, 'produtor') }
    const comDois = { ...comKelly, ...aplicarAlocacaoEquipe(comKelly, rafaela, 'produtor') }
    const comTecnico = { ...comDois, ...aplicarAlocacaoEquipe(comDois, matheus, 'tecnico') }

    expect(pessoasAlocadas(comTecnico, state.pessoas, 'produtor').map((item) => item.apelido).sort()).toEqual(['Kelly', 'Rafaela'])
    expect(pessoasAlocadas(comTecnico, state.pessoas, 'tecnico').map((item) => item.apelido)).toEqual(['Matheus'])
    expect(comTecnico.produtorResponsavelId).toBe(kelly.id)
    expect(comTecnico.tecnicoResponsavelId).toBe(matheus.id)

    const semKelly = { ...comTecnico, ...aplicarRemocaoEquipe(comTecnico, kelly.id, 'produtor', state.pessoas) }
    expect(pessoasAlocadas(semKelly, state.pessoas, 'produtor').map((item) => item.apelido)).toEqual(['Rafaela'])
    expect(semKelly.produtorResponsavelId).toBe(rafaela.id)
    expect(pessoasAlocadas(semKelly, state.pessoas, 'tecnico').map((item) => item.apelido)).toEqual(['Matheus'])

    const semTecnico = { ...semKelly, ...aplicarRemocaoEquipe(semKelly, matheus.id, 'tecnico', state.pessoas) }
    expect(pessoasAlocadas(semTecnico, state.pessoas, 'tecnico')).toHaveLength(0)
    expect(semTecnico.tecnicoResponsavelId).toBeUndefined()
    expect(pessoasAlocadas(semTecnico, state.pessoas, 'produtor').map((item) => item.apelido)).toEqual(['Rafaela'])
  })
})
