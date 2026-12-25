import { addDays, minutesToTime, timeToMinutes } from './dates'
import { horarioDoDia, hsDiariasMin, presencaMin, registroEfetivo, saidaFinal, totalDescansoMin } from './jornada'
import { eventoExcedeJornada, intervaloSobrepoeEvento, jornadaExcedeCargaPadrao } from './escalaCobertura'
import type { EscalaDia, Pessoa } from '../types'

export function dataHojeLocal(agora = new Date()): string {
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function rotuloBlocosHorario(reg: { entrada1?: string; saida1?: string; entrada2?: string; saida2?: string; turnoInicio?: string; turnoFim?: string }): string {
  const entrada1 = reg.entrada1 ?? reg.turnoInicio ?? '—'
  const saida1 = reg.saida1 ?? '—'
  if (reg.entrada2 && reg.saida2) return `${entrada1}–${saida1} · ${reg.entrada2}–${reg.saida2}`
  return `${entrada1}–${reg.saida2 ?? reg.turnoFim ?? saida1}`
}

export interface EventoHorarioEscala {
  horaInicio: string
  horaFim: string
  montagemInicio?: string
  aberturaPortas?: string
  desmontagem?: string
}

export interface JornadaPelosEventos extends HorarioCalculado {
  horaExtra: boolean
  descansoMin: number | null
  alertaDescanso: string | null
  eventoExcedeCarga: boolean
  intervaloDuranteEvento: boolean
  orientacaoIntervalo: string | null
}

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

export function filtrarMinhaEscala<T extends { id: string }>(equipe: T[], sessaoId: string, somenteMinha: boolean): T[] {
  return somenteMinha ? equipe.filter((pessoa) => pessoa.id === sessaoId) : equipe
}

function inicioDoEvento(evento: EventoHorarioEscala): string {
  return [evento.montagemInicio, evento.aberturaPortas, evento.horaInicio].filter((hora): hora is string => Boolean(hora)).sort()[0] ?? evento.horaInicio
}

function fimDoEvento(evento: EventoHorarioEscala): string {
  return [evento.desmontagem, evento.horaFim].filter((hora): hora is string => Boolean(hora)).sort().at(-1) ?? evento.horaFim
}

export function jornadaPelosEventos(
  pessoa: Pessoa,
  data: string,
  eventos: EventoHorarioEscala[],
  escala: EscalaDia[],
  turnoAtual?: { entrada1?: string },
): JornadaPelosEventos | null {
  if (!eventos.length) return null
  const inicioEv = eventos.map(inicioDoEvento).sort()[0]
  const fimEv = eventos.map(fimDoEvento).sort().at(-1)!
  const carga = pessoa.horarioPadrao.cargaDiariaMin
  const intervalo = pessoa.horarioPadrao.intervaloMin
  const presenca = carga + intervalo
  const padrao = horarioDoDia(pessoa, data)
  const inicioMin = timeToMinutes(inicioEv)
  const fimMin = timeToMinutes(fimEv)
  const duracao = Math.max(0, fimMin - inicioMin)

  let entradaMin = inicioMin
  let saidaAlvo = inicioMin + presenca
  let horaExtra = false

  if (duracao > carga) {
    entradaMin = inicioMin
    saidaAlvo = fimMin
    horaExtra = true
  } else if (fimMin > timeToMinutes(padrao.saida) || inicioMin >= 12 * 60) {
    saidaAlvo = fimMin
    entradaMin = saidaAlvo - presenca
    if (entradaMin > inicioMin) {
      entradaMin = inicioMin
      saidaAlvo = Math.max(fimMin, entradaMin + presenca)
      horaExtra = saidaAlvo - entradaMin - intervalo > carga
    }
  } else {
    entradaMin = inicioMin
    saidaAlvo = entradaMin + presenca
    if (saidaAlvo < fimMin) {
      saidaAlvo = fimMin
      horaExtra = true
    }
  }

  let alertaDescanso: string | null = null
  let descansoMin: number | null = null
  const anterior = registroEfetivo(pessoa, addDays(data, -1), escala)
  const trabalhouOntem = (anterior.status ?? (anterior.codigo === 'trabalho' ? 'trabalho' : 'folga')) === 'trabalho' || anterior.codigo === 'trabalho'
  const saidaAnterior = trabalhouOntem ? saidaFinal(anterior) : undefined
  if (saidaAnterior) {
    const minimoMin = timeToMinutes(saidaAnterior) + 11 * 60 - 24 * 60
    descansoMin = totalDescansoMin(saidaAnterior, minutesToTime(Math.max(0, entradaMin)))
    if (minimoMin > 0 && entradaMin < minimoMin) {
      if (minimoMin <= inicioMin) {
        entradaMin = minimoMin
        if (!horaExtra) saidaAlvo = Math.max(saidaAlvo, entradaMin + presenca)
        descansoMin = totalDescansoMin(saidaAnterior, minutesToTime(entradaMin))
      } else {
        alertaDescanso = `Descanso abaixo de 11h em relação ao dia anterior — mínimo recomendado às ${minutesToTime(minimoMin)}`
      }
    }
  }

  let entrada1 = minutesToTime(Math.max(0, entradaMin))
  if (turnoAtual?.entrada1 && timeToMinutes(turnoAtual.entrada1) < timeToMinutes(entrada1)) {
    entrada1 = turnoAtual.entrada1
  }
  const base = horariosAposEntrada(pessoa, data, entrada1)
  const saida2 = minutesToTime(Math.max(timeToMinutes(base.saida2), saidaAlvo, fimMin))
  if (timeToMinutes(saida2) - timeToMinutes(entrada1) - intervalo > carga) horaExtra = true

  const principais = eventos.map((evento) => ({ horaInicio: evento.horaInicio, horaFim: evento.horaFim }))
  let saida1 = base.saida1
  let entrada2 = base.entrada2
  if (intervaloSobrepoeEvento(saida1, entrada2, principais)) {
    const eventoIni = Math.min(...principais.map((evento) => timeToMinutes(evento.horaInicio)))
    const eventoFim = Math.max(...principais.map((evento) => timeToMinutes(evento.horaFim)))
    const antesFim = eventoIni
    const antesIni = antesFim - intervalo
    const depoisIni = eventoFim
    const depoisFim = depoisIni + intervalo
    if (antesIni >= timeToMinutes(entrada1) && antesFim <= timeToMinutes(saida2)) {
      saida1 = minutesToTime(antesIni)
      entrada2 = minutesToTime(antesFim)
    } else if (depoisIni >= timeToMinutes(entrada1) && depoisFim <= timeToMinutes(saida2)) {
      saida1 = minutesToTime(depoisIni)
      entrada2 = minutesToTime(depoisFim)
    }
  }
  const intervaloDuranteEvento = intervaloSobrepoeEvento(saida1, entrada2, principais)
  const eventoLongo = eventoExcedeJornada(pessoa, eventos)
  const hsDiarias = hsDiariasMin({ entrada1, saida1, entrada2, saida2, intervaloMin: base.intervaloMin }, base.intervaloMin)
  const excedeCarga = jornadaExcedeCargaPadrao(hsDiarias, pessoa.horarioPadrao.cargaDiariaMin)

  return {
    ...base,
    entrada1,
    saida1,
    entrada2,
    saida2,
    horarioDiferenciado: entrada1 !== padrao.entrada || saida2 !== padrao.saida,
    horaExtra: horaExtra || eventoLongo || excedeCarga,
    descansoMin,
    alertaDescanso,
    eventoExcedeCarga: eventoLongo || excedeCarga,
    intervaloDuranteEvento,
    orientacaoIntervalo: intervaloDuranteEvento
      ? `O intervalo ${saida1}–${entrada2} cai durante o evento. Encaixe a chegada de um segundo colaborador do mesmo cargo e campus para cobrir o intervalo.`
      : null,
  }
}
