import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { navDaPessoa, podeAcessarRota } from '../src/lib/acesso'
import { folgasPadraoSemana, horariosAposEntrada, preencherSemanaColaborador } from '../src/lib/escalaHorario'
import { horarioPadraoBase } from '../src/lib/jornada'
import {
  AVISO_BH_TOTVS,
  podeEditarAbaLocal,
  podeVerBh,
  podeVerFormatura,
  podeVerGrandesEventos,
  podeVerLocaisTecnica,
} from '../src/lib/visibilidade'
import type { Pessoa } from '../src/types'

function pessoa(id: string): Pessoa {
  return criarEstadoDemo().pessoas.find((p) => p.id === id)!
}

describe('visibilidade do banco de horas', () => {
  it('oculta BH para técnico e produtor comuns e mostra para escala e coordenação com aviso TOTVS', () => {
    const matheus = pessoa('eq-16')
    const kelly = pessoa('eq-11')
    const julia = pessoa('eq-10')
    const pamella = pessoa('eq-17')
    const claiton = pessoa('eq-06')
    const adriano = pessoa('eq-adriano')
    const catia = pessoa('eq-catia')
    const gustavo = pessoa('eq-gustavo')

    expect(podeVerBh(matheus)).toBe(false)
    expect(podeVerBh(kelly)).toBe(false)
    expect(podeVerBh(julia)).toBe(false)
    expect(podeVerBh(pamella)).toBe(true)
    expect(podeVerBh(claiton)).toBe(true)
    expect(podeVerBh(adriano)).toBe(true)
    expect(podeVerBh(catia)).toBe(true)
    expect(podeVerBh(gustavo)).toBe(true)
    expect(AVISO_BH_TOTVS).toBe('Estimativa · ponto oficial no TOTVS')
    expect(podeVerBh({ ...kelly, podeVerBh: true })).toBe(true)
    expect(podeVerBh({ ...kelly, organizaEscala: true, podeVerBh: false })).toBe(true)
  })
})

describe('permissão de Locais / Técnica', () => {
  it('técnico edita as 5 abas e produtor só edita mobiliário', () => {
    const matheus = pessoa('eq-16')
    const kelly = pessoa('eq-11')
    expect(podeVerLocaisTecnica(matheus)).toBe(true)
    expect(podeVerLocaisTecnica(kelly)).toBe(true)
    for (const aba of ['rider', 'estoque', 'manutencao', 'mobiliario', 'relatorios'] as const) {
      expect(podeEditarAbaLocal(matheus, aba)).toBe(true)
      expect(podeEditarAbaLocal(kelly, aba)).toBe(aba === 'mobiliario')
    }
    expect(podeAcessarRota(matheus, '/locais')).toBe(true)
  })
})

describe('visibilidade de Formaturas e Grandes Eventos', () => {
  it('mostra as guias só para designados e coordenação', () => {
    const rafaela = pessoa('eq-19')
    const jamille = pessoa('eq-07')
    const brunna = pessoa('eq-03')
    const caroline = pessoa('eq-04')
    const jonas = pessoa('eq-09')
    const pamella = pessoa('eq-17')
    const kelly = pessoa('eq-11')
    const adriano = pessoa('eq-adriano')

    expect(podeVerFormatura(rafaela)).toBe(true)
    expect(podeVerFormatura(jamille)).toBe(true)
    expect(podeVerFormatura(brunna)).toBe(true)
    expect(podeVerFormatura(adriano)).toBe(true)
    expect(podeVerFormatura(kelly)).toBe(false)
    expect(navDaPessoa(rafaela).some((item) => item.to === '/formaturas')).toBe(true)
    expect(navDaPessoa(kelly).some((item) => item.to === '/formaturas')).toBe(false)
    expect(podeAcessarRota(kelly, '/formaturas')).toBe(false)

    expect(podeVerGrandesEventos(caroline)).toBe(true)
    expect(podeVerGrandesEventos(jonas)).toBe(true)
    expect(podeVerGrandesEventos(pamella)).toBe(true)
    expect(podeVerGrandesEventos(kelly)).toBe(false)
    expect(navDaPessoa(caroline).some((item) => item.to === '/grandes-eventos')).toBe(true)
    expect(navDaPessoa(kelly).some((item) => item.to === '/grandes-eventos')).toBe(false)
    expect(podeAcessarRota(kelly, '/grandes-eventos')).toBe(false)
  })
})

describe('automação da escala', () => {
  it('usa almoço às 12h na entrada padrão e intervalo 3h depois quando a entrada muda', () => {
    const kelly = { ...pessoa('eq-11'), horarioPadrao: horarioPadraoBase('8h') }
    const padrao = horariosAposEntrada(kelly, '2027-08-18', '08:00')
    expect(padrao.saida1).toBe('12:00')
    expect(padrao.entrada2).toBe('13:00')
    expect(padrao.saida2).toBe('17:00')

    const diferente = horariosAposEntrada(kelly, '2027-08-18', '09:00')
    expect(diferente.saida1).toBe('12:00')
    expect(diferente.entrada2).toBe('13:00')
    expect(diferente.saida2).toBe('18:00')
    expect(diferente.horarioDiferenciado).toBe(true)

    const tarde = horariosAposEntrada(kelly, '2027-08-18', '10:00')
    expect(tarde.saida1).toBe('13:00')
    expect(tarde.entrada2).toBe('14:00')
    expect(tarde.saida2).toBe('19:00')
  })

  it('preenche a semana inteira com turno padrão e duas folgas', () => {
    const kelly = { ...pessoa('eq-11'), horarioPadrao: horarioPadraoBase('8h') }
    const dias = ['2027-08-16', '2027-08-17', '2027-08-18', '2027-08-19', '2027-08-20', '2027-08-21', '2027-08-22']
    const folgas = folgasPadraoSemana(kelly, dias)
    expect(folgas).toEqual(['2027-08-21', '2027-08-22'])
    const semana = preencherSemanaColaborador(kelly, dias, folgas)
    expect(semana).toHaveLength(7)
    expect(semana.filter((d) => d.status === 'trabalho')).toHaveLength(5)
    expect(semana.filter((d) => d.status === 'folga')).toHaveLength(2)
    expect(semana.find((d) => d.data === '2027-08-18')?.saida1).toBe('12:00')
    expect(semana.find((d) => d.data === '2027-08-18')?.saida2).toBe('17:00')
  })
})
