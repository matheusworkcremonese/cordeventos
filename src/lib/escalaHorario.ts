import { minutesToTime, timeToMinutes } from './dates'
import { horarioDoDia, presencaMin } from './jornada'
import type { EscalaDia, Pessoa } from '../types'

export interface HorarioCalculado {
  entrada1: string
  saida1: string
  entrada2: string
  saida2: string
  intervaloMin: number
  horarioDiferenciado: boolean
}

export function padraoTemAlmoco12(pessoa: Pessoa, data: string): boolean {
  const padrao = horarioDoDia(pessoa, data)
  if (!padrao.trabalha) return false
  const inicio = timeToMinutes(padrao.entrada)
  const fim = timeToMinutes(padrao.saida)
  return inicio < 12 * 60 && fim >= 12 * 60 + pessoa.horarioPadrao.intervaloMin
}

export function horariosAposEntrada(pessoa: Pessoa, data: string, entrada1: string): HorarioCalculado {
  const padrao = horarioDoDia(pessoa, data)
  const intervaloMin = pessoa.horarioPadrao.intervaloMin
  const usaAlmoco12 = entrada1 === padrao.entrada && padraoTemAlmoco12(pessoa, data)
  const saida1 = usaAlmoco12 ? '12:00' : minutesToTime(timeToMinutes(entrada1) + 180)
  const entrada2 = minutesToTime(timeToMinutes(saida1) + intervaloMin)
  const bloco1 = presencaMin(entrada1, saida1)
  const resto = Math.max(0, pessoa.horarioPadrao.cargaDiariaMin - bloco1)
  const saida2 = minutesToTime(timeToMinutes(entrada2) + resto)
  return {
    entrada1,
    saida1,
    entrada2,
    saida2,
    intervaloMin,
    horarioDiferenciado: entrada1 !== padrao.entrada || saida2 !== padrao.saida,
  }
}

export function preencherSemanaColaborador(
  pessoa: Pessoa,
  dias: string[],
  folgas: string[],
): EscalaDia[] {
  const folgaSet = new Set(folgas)
  return dias.map((data) => {
    const padrao = horarioDoDia(pessoa, data)
    const folga = folgaSet.has(data) || !padrao.trabalha
    if (folga) {
      return {
        id: `${pessoa.id}-${data}`,
        pessoaId: pessoa.id,
        data,
        tipo: 'folga',
        status: 'folga',
        codigo: 'folga',
        campus: pessoa.campus === 'POA' ? 'POA' : 'SL',
      }
    }
    const horario = horariosAposEntrada(pessoa, data, padrao.entrada)
    return {
      id: `${pessoa.id}-${data}`,
      pessoaId: pessoa.id,
      data,
      tipo: 'turno',
      status: 'trabalho',
      codigo: 'trabalho',
      turno: timeToMinutes(horario.entrada1) >= 12 * 60 ? 'T/N' : 'M/T',
      turnoInicio: horario.entrada1,
      turnoFim: horario.saida2,
      entrada1: horario.entrada1,
      saida1: horario.saida1,
      entrada2: horario.entrada2,
      saida2: horario.saida2,
      intervaloMin: horario.intervaloMin,
      intervaloManual: false,
      horarioDiferenciado: false,
      campus: pessoa.campus === 'POA' ? 'POA' : 'SL',
    }
  })
}

export function folgasPadraoSemana(pessoa: Pessoa, dias: string[]): string[] {
  return dias.filter((data) => !horarioDoDia(pessoa, data).trabalha)
}
