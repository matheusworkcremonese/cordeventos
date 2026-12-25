import { addDays, startOfWeekMonday } from './dates'
import { dataHojeLocal } from './escalaHorario'
import { eventosDoDia, registroEfetivo, statusDoDia } from './jornada'
import { pessoaEscaladaNoEvento } from './checklistEvento'
import type { EscalaDia, Pessoa, Solicitacao } from '../types'

export const DATA_DEMO_MOBILE = '2027-08-18'

export function dataReferenciaMobile(escala: EscalaDia[], hoje = dataHojeLocal()): string {
  return escala.some((dia) => dia.data === hoje) ? hoje : DATA_DEMO_MOBILE
}

export function eventosDaPessoaNoDia(pessoa: Pessoa, data: string, eventos: Solicitacao[]): Solicitacao[] {
  return eventosDoDia(data, eventos).filter((evento) => pessoaEscaladaNoEvento(pessoa, evento))
}

export function resumoDiaPessoa(pessoa: Pessoa, data: string, escala: EscalaDia[], eventos: Solicitacao[]) {
  const registro = registroEfetivo(pessoa, data, escala)
  const status = statusDoDia(escala.find((dia) => dia.pessoaId === pessoa.id && dia.data === data), pessoa, data)
  return {
    registro,
    status,
    eventos: eventosDaPessoaNoDia(pessoa, data, eventos),
  }
}

export function diasDaSemana(referencia: string): string[] {
  const inicio = startOfWeekMonday(referencia)
  return Array.from({ length: 7 }, (_, i) => addDays(inicio, i))
}
