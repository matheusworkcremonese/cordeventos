import { minutesToTime, timeToMinutes } from './dates'
import { formatHorasPlanilha, hsDiariasMin } from './jornada'
import type { Pessoa } from '../types'

export const TETO_EXTRA_CLT_MIN = 120

export interface HorarioCobertura {
  entrada1: string
  saida1: string
  entrada2: string
  saida2: string
  intervaloMin: number
  hsDiariasMin: number
  extraMin: number
}

export interface ResultadoCoberturaDupla {
  primeiro: HorarioCobertura
  segundo: HorarioCobertura
  janelaInicio: string
  janelaFim: string
  precisaTerceiroApoio: boolean
  aviso: string | null
  resumo: string
}

interface EventoJanela {
  horaInicio: string
  horaFim: string
}

function tetoTrabalhadoMin(pessoa: Pessoa): number {
  return pessoa.horarioPadrao.cargaDiariaMin + TETO_EXTRA_CLT_MIN
}

function presencaNormalMin(pessoa: Pessoa): number {
  return pessoa.horarioPadrao.cargaDiariaMin + pessoa.horarioPadrao.intervaloMin
}

function presencaTetoMin(pessoa: Pessoa): number {
  return tetoTrabalhadoMin(pessoa) + pessoa.horarioPadrao.intervaloMin
}

function intervaloSobrepoe(saida1: number, entrada2: number, eventos: EventoJanela[]): boolean {
  return eventos.some((evento) => saida1 < timeToMinutes(evento.horaFim) && timeToMinutes(evento.horaInicio) < entrada2)
}

function montarHorario(
  pessoa: Pessoa,
  inicioMin: number,
  fimMin: number,
  eventos: EventoJanela[],
): HorarioCobertura {
  const intervalo = pessoa.horarioPadrao.intervaloMin
  const presenca = Math.max(intervalo + 2, fimMin - inicioMin)
  const trabalhado = Math.max(0, presenca - intervalo)
  const bloco1 = Math.max(1, Math.floor(trabalhado / 2))
  let saida1 = inicioMin + bloco1
  let entrada2 = saida1 + intervalo
  if (intervaloSobrepoe(saida1, entrada2, eventos)) {
    const eventoIni = Math.min(...eventos.map((evento) => timeToMinutes(evento.horaInicio)))
    const eventoFim = Math.max(...eventos.map((evento) => timeToMinutes(evento.horaFim)))
    const antesFim = eventoIni
    const antesIni = antesFim - intervalo
    const depoisIni = eventoFim
    const depoisFim = depoisIni + intervalo
    if (antesIni > inicioMin && antesFim < fimMin) {
      saida1 = antesIni
      entrada2 = antesFim
    } else if (depoisIni > inicioMin && depoisFim < fimMin) {
      saida1 = depoisIni
      entrada2 = depoisFim
    }
  }
  const horario = {
    entrada1: minutesToTime(inicioMin),
    saida1: minutesToTime(saida1),
    entrada2: minutesToTime(entrada2),
    saida2: minutesToTime(fimMin),
    intervaloMin: intervalo,
  }
  const hs = hsDiariasMin(horario, intervalo)
  return {
    ...horario,
    hsDiariasMin: hs,
    extraMin: Math.max(0, hs - pessoa.horarioPadrao.cargaDiariaMin),
  }
}

function rotuloHorario(pessoa: Pessoa, horario: HorarioCobertura): string {
  return `${pessoa.apelido}: ${horario.entrada1}–${horario.saida1} · ${horario.entrada2}–${horario.saida2} (${formatHorasPlanilha(horario.hsDiariasMin)})`
}

export function calcularCoberturaDupla(opts: {
  primeiro: Pessoa
  segundo: Pessoa
  janelaInicio: string
  janelaFim: string
  eventos?: EventoJanela[]
}): ResultadoCoberturaDupla {
  const eventos = opts.eventos ?? []
  const inicio = timeToMinutes(opts.janelaInicio)
  const fim = timeToMinutes(opts.janelaFim)
  const normal1 = presencaNormalMin(opts.primeiro)
  const normal2 = presencaNormalMin(opts.segundo)
  const teto1 = presencaTetoMin(opts.primeiro)
  const teto2 = presencaTetoMin(opts.segundo)

  let fim1 = Math.min(fim, inicio + normal1)
  let inicio2 = Math.max(inicio, fim - normal2)
  let precisaTerceiroApoio = false

  if (inicio2 > fim1) {
    let falta = inicio2 - fim1
    const extraMax1 = Math.min(TETO_EXTRA_CLT_MIN, teto1 - normal1)
    const extraMax2 = Math.min(TETO_EXTRA_CLT_MIN, teto2 - normal2)
    const extra1 = Math.min(extraMax1, Math.ceil(falta / 2))
    falta -= extra1
    const extra2 = Math.min(extraMax2, falta)
    falta -= extra2
    fim1 = Math.min(fim, fim1 + extra1)
    inicio2 = Math.max(inicio, inicio2 - extra2)
    if (inicio2 > fim1 || falta > 0) {
      fim1 = Math.min(fim, inicio + teto1)
      inicio2 = Math.max(inicio, fim - teto2)
      precisaTerceiroApoio = inicio2 > fim1
    }
  }

  const primeiro = montarHorario(opts.primeiro, inicio, fim1, eventos)
  const segundo = montarHorario(opts.segundo, inicio2, fim, eventos)
  if (primeiro.hsDiariasMin > tetoTrabalhadoMin(opts.primeiro) || segundo.hsDiariasMin > tetoTrabalhadoMin(opts.segundo)) {
    precisaTerceiroApoio = true
  }

  const aviso = precisaTerceiroApoio
    ? 'Mesmo com o teto CLT de +2h por colaborador, a janela continua descoberta. É necessário um 3º apoio ou freelancer.'
    : null

  return {
    primeiro,
    segundo,
    janelaInicio: opts.janelaInicio,
    janelaFim: opts.janelaFim,
    precisaTerceiroApoio,
    aviso,
    resumo: `${rotuloHorario(opts.primeiro, primeiro)} | ${rotuloHorario(opts.segundo, segundo)}`,
  }
}

export function janelaCoberturaDupla(opts: {
  entrada1: string
  saidaFinal: string
  eventos: { horaInicio: string; horaFim: string; montagemInicio?: string; aberturaPortas?: string; desmontagem?: string }[]
}): { inicio: string; fim: string } {
  const inicios = [opts.entrada1, ...opts.eventos.map((evento) => evento.montagemInicio || evento.aberturaPortas || evento.horaInicio)]
  const fins = [opts.saidaFinal, ...opts.eventos.map((evento) => evento.desmontagem || evento.horaFim)]
  return {
    inicio: inicios.filter(Boolean).sort()[0] ?? opts.entrada1,
    fim: fins.filter(Boolean).sort().at(-1) ?? opts.saidaFinal,
  }
}
