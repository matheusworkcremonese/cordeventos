import { timeToMinutes } from './dates'
import { eventosDoDia, idEventoPai, statusDoDia } from './jornada'
import type { EscalaDia, Pessoa, Solicitacao } from '../types'

export function duracaoEventosMin(eventos: { horaInicio: string; horaFim: string; montagemInicio?: string; desmontagem?: string }[]): number {
  if (!eventos.length) return 0
  const inicio = Math.min(...eventos.map((e) => timeToMinutes(e.montagemInicio || e.horaInicio)))
  const fim = Math.max(...eventos.map((e) => timeToMinutes(e.desmontagem || e.horaFim)))
  return Math.max(0, fim - inicio)
}

export function eventoExcedeJornada(pessoa: Pessoa, eventos: { horaInicio: string; horaFim: string; montagemInicio?: string; desmontagem?: string }[]): boolean {
  return duracaoEventosMin(eventos) > pessoa.horarioPadrao.cargaDiariaMin
}

export function jornadaExcedeCargaPadrao(hsDiariasMin: number, cargaDiariaMin: number): boolean {
  return hsDiariasMin > cargaDiariaMin
}

export function precisaSugerirColega(opts: {
  hsDiariasMin: number
  cargaDiariaMin: number
  eventoLongo: boolean
  horaExtra: boolean
  orientacaoIntervalo: boolean
}): boolean {
  return opts.eventoLongo
    || opts.horaExtra
    || opts.orientacaoIntervalo
    || jornadaExcedeCargaPadrao(opts.hsDiariasMin, opts.cargaDiariaMin)
}

export function intervaloSobrepoeEvento(
  saida1: string,
  entrada2: string,
  eventos: { horaInicio: string; horaFim: string }[],
): boolean {
  if (!saida1 || !entrada2 || !eventos.length) return false
  const ini = timeToMinutes(saida1)
  const fim = timeToMinutes(entrada2)
  return eventos.some((evento) => ini < timeToMinutes(evento.horaFim) && timeToMinutes(evento.horaInicio) < fim)
}

export function sugerirSegundoColaborador(opts: {
  pessoa: Pessoa
  data: string
  pessoas: Pessoa[]
  escala: EscalaDia[]
  eventos: Solicitacao[]
}): Pessoa | null {
  const { pessoa, data, pessoas, escala, eventos } = opts
  const ocupados = new Set(
    eventosDoDia(data, eventos).flatMap((evento) => {
      const pai = eventos.find((item) => item.id === idEventoPai(evento.id)) ?? evento
      return pai.equipeExecucaoIds
    }),
  )
  const candidatos = pessoas.filter((candidato) => {
    if (!candidato.ativo || candidato.id === pessoa.id) return false
    if (candidato.papel !== pessoa.papel) return false
    if (candidato.campus !== pessoa.campus && candidato.campus !== 'Ambos' && pessoa.campus !== 'Ambos') return false
    if (ocupados.has(candidato.id)) return false
    const status = statusDoDia(escala.find((d) => d.pessoaId === candidato.id && d.data === data), candidato, data)
    return status === 'trabalho'
  })
  return candidatos[0] ?? null
}

export function orientacaoCoberturaIntervalo(primeiro: Pessoa, segundo: Pessoa | null, saida1: string, entrada2: string): string {
  const quem = segundo ? segundo.apelido : 'um segundo colaborador do mesmo cargo e campus'
  return `O intervalo ${saida1}–${entrada2} cai durante o evento. Encaixe a chegada de ${quem} para cobrir o intervalo de ${primeiro.apelido}.`
}
