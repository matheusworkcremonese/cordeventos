import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { riderExemplo } from '../src/data/locaisInfo'
import { navDaPessoa } from '../src/lib/acesso'
import {
  filtrarMinhaEscala,
  jornadaPelosEventos,
} from '../src/lib/escalaHorario'
import {
  carregarLayoutHome,
  definirColunas,
  definirTamanhoWidget,
  layoutPadrao,
  restaurarLayoutHome,
  salvarLayoutHome,
  type HomeStorage,
} from '../src/lib/homeLayout'
import { horarioPadraoBase } from '../src/lib/jornada'
import { htmlRiderPdf } from '../src/lib/riderPdf'
import { podeCriarEventoDireto } from '../src/lib/visibilidade'
import { CATEGORIAS_RIDER, type Pessoa } from '../src/types'
import { localPorNome } from '../src/data/catalogs'

function memoria(): HomeStorage {
  const mapa = new Map<string, string>()
  return {
    getItem: (chave) => mapa.get(chave) ?? null,
    setItem: (chave, valor) => { mapa.set(chave, valor) },
    removeItem: (chave) => { mapa.delete(chave) },
  }
}

function kelly(): Pessoa {
  return { ...criarEstadoDemo().pessoas.find((p) => p.apelido === 'Kelly')!, horarioPadrao: horarioPadraoBase('8h') }
}

describe('ajuste da escala pelos eventos', () => {
  it('monta 8h + 1h cobrindo evento que termina às 22:00 e evento que começa às 08:00', () => {
    const pessoa = kelly()
    const noite = jornadaPelosEventos(pessoa, '2027-08-18', [{ horaInicio: '19:00', horaFim: '22:00' }], [])
    expect(noite?.entrada1).toBe('13:00')
    expect(noite?.saida1).toBe('16:00')
    expect(noite?.entrada2).toBe('17:00')
    expect(noite?.saida2).toBe('22:00')

    const manha = jornadaPelosEventos(pessoa, '2027-08-18', [{ horaInicio: '08:00', horaFim: '12:00' }], [])
    expect(manha?.entrada1).toBe('08:00')
    expect(manha?.saida1).toBe('12:00')
    expect(manha?.entrada2).toBe('13:00')
    expect(manha?.saida2).toBe('17:00')
  })

  it('considera montagem, sinaliza hora extra e alerta descanso abaixo de 11h', () => {
    const pessoa = kelly()
    const longo = jornadaPelosEventos(pessoa, '2027-08-18', [{
      horaInicio: '09:00',
      horaFim: '20:00',
      montagemInicio: '08:00',
      desmontagem: '21:00',
    }], [])
    expect(longo?.entrada1).toBe('08:00')
    expect(longo?.saida2).toBe('21:00')
    expect(longo?.horaExtra).toBe(true)

    const escala = [{
      id: 'ontem',
      pessoaId: pessoa.id,
      data: '2027-08-17',
      tipo: 'turno' as const,
      status: 'trabalho' as const,
      codigo: 'trabalho' as const,
      entrada1: '14:00',
      saida1: '18:00',
      entrada2: '19:00',
      saida2: '23:00',
      turnoInicio: '14:00',
      turnoFim: '23:00',
    }]
    const cedo = jornadaPelosEventos(pessoa, '2027-08-18', [{ horaInicio: '08:00', horaFim: '12:00' }], escala)
    expect(cedo?.alertaDescanso).toBe('Descanso abaixo de 11h em relação ao dia anterior — mínimo recomendado às 10:00')
  })
})

describe('filtros da escala, menu e novo evento', () => {
  it('filtra Minha escala, usa Hoje operacional e esconde Solicitar e Novo Evento para técnicos', () => {
    const state = criarEstadoDemo()
    const equipe = state.pessoas.filter((p) => ['produtor', 'tecnico', 'coordenador'].includes(p.papel))
    expect(filtrarMinhaEscala(equipe, 'eq-16', true).map((p) => p.id)).toEqual(['eq-16'])
    expect(filtrarMinhaEscala(equipe, 'eq-16', false).length).toBe(equipe.length)

    const adriano = state.pessoas.find((p) => p.id === 'eq-adriano')!
    const matheus = state.pessoas.find((p) => p.id === 'eq-16')!
    const claiton = state.pessoas.find((p) => p.id === 'eq-06')!
    const kellyPessoa = state.pessoas.find((p) => p.id === 'eq-11')!
    expect(navDaPessoa(adriano).some((item) => item.label === 'Solicitar')).toBe(false)
    expect(podeCriarEventoDireto(adriano)).toBe(true)
    expect(podeCriarEventoDireto(kellyPessoa)).toBe(true)
    expect(podeCriarEventoDireto(matheus)).toBe(false)
    expect(podeCriarEventoDireto(claiton)).toBe(false)
    expect(navDaPessoa(state.pessoas.find((p) => p.id === 'eq-sol')!).some((item) => item.to === '/solicitar')).toBe(true)
  })
})

describe('layout do Início e rider estruturado', () => {
  it('salva colunas e largura e restaura o padrão do cargo', () => {
    const tecnico = criarEstadoDemo().pessoas.find((p) => p.id === 'eq-16')!
    const storage = memoria()
    const padrao = layoutPadrao(tecnico)
    expect(padrao.colunas).toBe(3)
    const personalizado = definirTamanhoWidget(definirColunas(padrao, 2), 'minha_escala', 'largo')
    salvarLayoutHome(tecnico.id, personalizado, storage)
    const carregado = carregarLayoutHome(tecnico, storage)
    expect(carregado.colunas).toBe(2)
    expect(carregado.larguras.minha_escala).toBe('largo')
    const restaurado = restaurarLayoutHome(tecnico, storage)
    expect(restaurado.colunas).toBe(3)
    expect(restaurado.larguras).toEqual({})
  })

  it('monta rider por categorias padrão e gera HTML de PDF com cabeçalho Unisinos', () => {
    const local = localPorNome('Anfiteatro Padre Werner')!
    const itens = riderExemplo(local)
    expect(CATEGORIAS_RIDER).toHaveLength(6)
    expect(new Set(itens.map((item) => item.categoria)).size).toBe(6)
    expect(itens.every((item) => item.equipamento && item.quantidade > 0)).toBe(true)
    const html = htmlRiderPdf(local, 'Anfiteatro principal', '/foto.svg', itens)
    expect(html).toContain('#141B40')
    expect(html).toContain('Anfiteatro Padre Werner')
    expect(html).toContain('Sonorização (PA, mesas, microfones)')
    expect(html).toContain('Sistema PA line array')
    expect(html).toContain('Palco e Energia')
    expect(html).not.toContain('Palco e Energia (220V)')
  })
})
