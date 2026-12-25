import { parseISODate, timeToMinutes, minutesToTime } from './dates'
import { ocorrenciasExtras } from './diasEvento'
import type {
  CodigoEscala,
  DiaSemana,
  EscalaDia,
  HorarioPadrao,
  JornadaPadrao,
  Pessoa,
  Solicitacao,
  StatusDiaEscala,
  TipoDiaEscala,
  TurnoAula,
} from '../types'

export const DIAS_SEMANA: { id: DiaSemana; label: string }[] = [
  { id: 1, label: 'Seg' },
  { id: 2, label: 'Ter' },
  { id: 3, label: 'Qua' },
  { id: 4, label: 'Qui' },
  { id: 5, label: 'Sex' },
  { id: 6, label: 'Sáb' },
  { id: 0, label: 'Dom' },
]

export function horarioPadraoBase(jornada: JornadaPadrao = '8h'): HorarioPadrao {
  const carga = jornada === '8h' ? 480 : 360
  const intervalo = jornada === '8h' ? 60 : 15
  const entrada = jornada === '8h' ? '08:00' : '14:00'
  const saida = jornada === '8h' ? '17:00' : '20:15'
  const dias = {} as HorarioPadrao['dias']
  for (let d = 0; d <= 6; d++) {
    const dia = d as DiaSemana
    dias[dia] = {
      trabalha: dia >= 1 && dia <= 5,
      entrada,
      saida,
    }
  }
  return { jornada, cargaDiariaMin: carga, intervaloMin: intervalo, bancoHorasInicialMin: 0, dias }
}

export function aplicarJornada(horario: HorarioPadrao, jornada: JornadaPadrao): HorarioPadrao {
  const base = horarioPadraoBase(jornada)
  return {
    ...horario,
    jornada,
    cargaDiariaMin: base.cargaDiariaMin,
    intervaloMin: base.intervaloMin,
  }
}

export function aplicarDiasUteis(horario: HorarioPadrao, entrada: string, saida: string): HorarioPadrao {
  const dias = { ...horario.dias }
  for (const d of [1, 2, 3, 4, 5] as DiaSemana[]) {
    dias[d] = { ...dias[d], trabalha: true, entrada, saida }
  }
  return { ...horario, dias }
}

export function diaSemana(data: string): DiaSemana {
  return parseISODate(data).getDay() as DiaSemana
}

export function horarioDoDia(pessoa: Pessoa, data: string) {
  return pessoa.horarioPadrao.dias[diaSemana(data)]
}

export function presencaMin(entrada: string, saida: string): number {
  let fim = timeToMinutes(saida)
  const ini = timeToMinutes(entrada)
  if (fim <= ini) fim += 24 * 60
  return Math.max(0, fim - ini)
}

/** 8h ou presença acima de 6h15 → 60 min; turno 6h até 6h → 15 min. Intervalo do colaborador prevalece quando informado. */
export function intervaloAutomaticoMin(jornada: JornadaPadrao, presenca: number, intervaloPadrao?: number): number {
  if (intervaloPadrao != null) return intervaloPadrao
  if (jornada === '8h' || presenca > 6 * 60 + 15) return 60
  return 15
}

export function jornadaLiquidaMin(entrada: string, saida: string, intervaloMin: number): number {
  return Math.max(0, presencaMin(entrada, saida) - intervaloMin)
}

export function statusFromCodigo(codigo: CodigoEscala): StatusDiaEscala {
  if (codigo === 'trabalho') return 'trabalho'
  if (codigo === 'compensacao') return 'compensacao'
  if (codigo === 'folga' || codigo === 'folga_normal' || codigo === 'folga_obrigatoria') return 'folga'
  return 'ausencia'
}

export function codigoFromStatus(status: StatusDiaEscala, tipo?: TipoDiaEscala): CodigoEscala {
  if (status === 'trabalho') return 'trabalho'
  if (status === 'compensacao') return 'compensacao'
  if (tipo === 'folga_obrigatoria') return 'folga_obrigatoria'
  if (status === 'folga') return 'folga'
  if (tipo === 'atestado') return 'atestado'
  if (tipo === 'licenca') return 'licenca'
  return 'ferias'
}

export function statusDoDia(dia: EscalaDia | undefined, pessoa: Pessoa, data: string): StatusDiaEscala {
  if (dia?.codigo) return statusFromCodigo(dia.codigo)
  if (dia?.status) return dia.status
  if (dia?.tipo === 'turno') return 'trabalho'
  if (dia?.tipo === 'folga' || dia?.tipo === 'folga_obrigatoria') return 'folga'
  if (dia?.tipo === 'banco_horas') return 'compensacao'
  if (dia?.tipo === 'ferias' || dia?.tipo === 'atestado' || dia?.tipo === 'licenca') return 'ausencia'
  return horarioDoDia(pessoa, data).trabalha ? 'trabalho' : 'folga'
}

export function tipoFromStatus(status: StatusDiaEscala): TipoDiaEscala {
  if (status === 'trabalho') return 'turno'
  if (status === 'folga') return 'folga'
  if (status === 'compensacao') return 'banco_horas'
  return 'ferias'
}

export function tipoFromCodigo(codigo: CodigoEscala): TipoDiaEscala {
  if (codigo === 'trabalho') return 'turno'
  if (codigo === 'compensacao') return 'banco_horas'
  if (codigo === 'folga_obrigatoria') return 'folga_obrigatoria'
  if (codigo === 'folga' || codigo === 'folga_normal') return 'folga'
  if (codigo === 'atestado') return 'atestado'
  if (codigo === 'licenca' || codigo === 'licenca_maternidade') return 'licenca'
  return 'ferias'
}

export function registroEfetivo(pessoa: Pessoa, data: string, escala: EscalaDia[]): EscalaDia {
  const existente = escala.find((d) => d.pessoaId === pessoa.id && d.data === data)
  const padrao = horarioDoDia(pessoa, data)
  const status = statusDoDia(existente, pessoa, data)
  const entrada = existente?.turnoInicio ?? padrao.entrada
  const saida = existente?.turnoFim ?? padrao.saida
  const intervalo = existente?.intervaloManual && existente.intervaloMin != null
    ? existente.intervaloMin
    : intervaloAutomaticoMin(
      pessoa.horarioPadrao.jornada,
      status === 'trabalho' ? presencaMin(entrada, saida) : 0,
      pessoa.horarioPadrao.intervaloMin,
    )
  const blocos = status === 'trabalho' ? blocosPadraoDoDia(pessoa, data, existente, entrada, saida, intervalo) : null
  return {
    id: existente?.id ?? `${pessoa.id}-${data}`,
    pessoaId: pessoa.id,
    data,
    tipo: existente?.codigo ? tipoFromCodigo(existente.codigo) : tipoFromStatus(status),
    status,
    codigo: existente?.codigo ?? codigoFromStatus(status, existente?.tipo),
    turno: existente?.turno ?? (timeToMinutes(entrada) >= 12 * 60 ? 'T/N' : 'M/T'),
    turnoInicio: blocos?.entrada1 ?? entrada,
    turnoFim: blocos?.saida2 ?? saida,
    entrada1: blocos?.entrada1 ?? existente?.entrada1 ?? entrada,
    saida1: blocos?.saida1 ?? existente?.saida1 ?? saida,
    entrada2: blocos?.entrada2 ?? existente?.entrada2,
    saida2: blocos?.saida2 ?? existente?.saida2,
    intervaloMin: status === 'trabalho' ? intervalo : 0,
    intervaloManual: existente?.intervaloManual ?? false,
    eventoIds: existente?.eventoIds ?? [],
    localNome: existente?.localNome,
    reservaIds: existente?.reservaIds ?? [],
    abrirLocal: existente?.abrirLocal,
    horarioDiferenciado: existente?.horarioDiferenciado,
    freelancer: existente?.freelancer,
    bhLiberadoMin: existente?.bhLiberadoMin,
    campus: existente?.campus ?? pessoa.campus,
  }
}

export interface SaldoDia {
  status: StatusDiaEscala
  presencaMin: number
  intervaloMin: number
  liquidaMin: number
  esperadaMin: number
  saldoMin: number
  trabalhouEmFolgaPadrao: boolean
}

export function calcularSaldoDia(pessoa: Pessoa, data: string, escala: EscalaDia[]): SaldoDia {
  const reg = registroEfetivo(pessoa, data, escala)
  const padrao = horarioDoDia(pessoa, data)
  const esperadaMin = padrao.trabalha ? pessoa.horarioPadrao.cargaDiariaMin : 0
  const status = reg.status ?? 'folga'
  if (reg.codigo === 'folga_obrigatoria' || reg.tipo === 'folga_obrigatoria') {
    return {
      status: 'folga',
      presencaMin: 0,
      intervaloMin: 0,
      liquidaMin: 0,
      esperadaMin: 0,
      saldoMin: 0,
      trabalhouEmFolgaPadrao: false,
    }
  }
  if (status !== 'trabalho') {
    const compensou = status === 'compensacao' && padrao.trabalha
    return {
      status,
      presencaMin: 0,
      intervaloMin: 0,
      liquidaMin: 0,
      esperadaMin,
      saldoMin: compensou ? -pessoa.horarioPadrao.cargaDiariaMin : 0,
      trabalhouEmFolgaPadrao: false,
    }
  }
  const entrada = reg.turnoInicio ?? padrao.entrada
  const saida = reg.turnoFim ?? padrao.saida
  const presenca = presencaMin(entrada, saida)
  const intervalo = reg.intervaloMin ?? intervaloAutomaticoMin(pessoa.horarioPadrao.jornada, presenca, pessoa.horarioPadrao.intervaloMin)
  const liquida = jornadaLiquidaMin(entrada, saida, intervalo)
  const trabalhouEmFolgaPadrao = !padrao.trabalha
  const saldoMin = trabalhouEmFolgaPadrao ? liquida : liquida - pessoa.horarioPadrao.cargaDiariaMin
  return { status, presencaMin: presenca, intervaloMin: intervalo, liquidaMin: liquida, esperadaMin, saldoMin, trabalhouEmFolgaPadrao }
}

export function formatMinutos(min: number): string {
  const sign = min > 0 ? '+' : min < 0 ? '−' : ''
  const abs = Math.abs(min)
  const h = Math.floor(abs / 60)
  const m = abs % 60
  if (min === 0) return '00h00'
  return `${sign}${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}`
}

export function formatDuracao(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h && m) return `${h}h${String(m).padStart(2, '0')}`
  if (h) return `${h}h`
  return `${m} min`
}

export function formatHorasPlanilha(min: number): string {
  const abs = Math.max(0, min)
  const h = Math.floor(abs / 60)
  const m = abs % 60
  return `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}`
}

export function idEventoPai(id: string): string {
  return id.includes(':') ? id.split(':')[0] : id
}

export function bancoAcumuladoMin(pessoa: Pessoa, escala: EscalaDia[], ateData?: string): number {
  const datas = new Set(escala.filter((d) => d.pessoaId === pessoa.id).map((d) => d.data))
  let total = pessoa.horarioPadrao.bancoHorasInicialMin
  for (const data of datas) {
    if (ateData && data > ateData) continue
    total += calcularSaldoDia(pessoa, data, escala).saldoMin
  }
  return total
}

export function bancoSemanaMin(pessoa: Pessoa, escala: EscalaDia[], dias: string[]): number {
  return dias.reduce((acc, data) => acc + calcularSaldoDia(pessoa, data, escala).saldoMin, 0)
}

export interface Resultado5x2 {
  trabalhados: number
  folgas: number
  ok: boolean
  alertas: string[]
  label: string
}

export function avaliar5x2(pessoa: Pessoa, escala: EscalaDia[], dias: string[]): Resultado5x2 {
  let trabalhados = 0
  let folgas = 0
  const alertas: string[] = []
  for (const data of dias) {
    const status = statusDoDia(escala.find((d) => d.pessoaId === pessoa.id && d.data === data), pessoa, data)
    const padrao = horarioDoDia(pessoa, data)
    if (status === 'trabalho') {
      trabalhados += 1
      if (!padrao.trabalha) alertas.push(`Escalado em folga padrão (${data.slice(8)}/${data.slice(5, 7)})`)
    } else if (status === 'folga' || status === 'compensacao') {
      folgas += 1
    }
  }
  if (trabalhados > 5) alertas.push('Mais de 5 dias trabalhados na semana')
  if (folgas < 2 && trabalhados + folgas >= 5) alertas.push('Menos de 2 folgas na semana')
  const ok = trabalhados <= 5 && folgas >= 2 && !alertas.some((a) => a.startsWith('Escalado'))
  return {
    trabalhados,
    folgas,
    ok,
    alertas,
    label: `${trabalhados}/5 · ${folgas} folga${folgas === 1 ? '' : 's'}`,
  }
}

function blocosPadraoDoDia(
  pessoa: Pessoa,
  data: string,
  existente: EscalaDia | undefined,
  entrada: string,
  saida: string,
  intervaloMin: number,
): { entrada1: string; saida1: string; entrada2: string; saida2: string } {
  if (existente?.entrada1 && existente.saida1 && existente.entrada2 && existente.saida2) {
    return {
      entrada1: existente.entrada1,
      saida1: existente.saida1,
      entrada2: existente.entrada2,
      saida2: existente.saida2,
    }
  }
  const entrada1 = existente?.entrada1 ?? entrada
  const padrao = horarioDoDia(pessoa, data)
  const usaAlmoco12 = entrada1 === padrao.entrada && timeToMinutes(entrada1) < 12 * 60 && timeToMinutes(saida) >= 12 * 60 + intervaloMin
  const saida1 = usaAlmoco12 ? '12:00' : minutesToTime(timeToMinutes(entrada1) + 180)
  const entrada2 = minutesToTime(timeToMinutes(saida1) + intervaloMin)
  const fimGuardado = existente?.saida2 ?? existente?.turnoFim ?? (existente?.saida1 && existente.saida1 !== saida1 ? existente.saida1 : saida)
  const saida2 = timeToMinutes(fimGuardado) > timeToMinutes(entrada2) ? fimGuardado : minutesToTime(timeToMinutes(entrada2) + Math.max(0, pessoa.horarioPadrao.cargaDiariaMin - presencaMin(entrada1, saida1)))
  return { entrada1, saida1, entrada2, saida2 }
}

export function eventosDoDia(data: string, eventos: Solicitacao[], opcoes?: { incluirCancelados?: boolean }): Solicitacao[] {
  const visivel = (evento: Solicitacao) => opcoes?.incluirCancelados || evento.status !== 'cancelado'
  const principais = eventos.filter((e) => e.data === data && visivel(e))
  const extras = eventos.flatMap((e) => visivel(e) ? ocorrenciasExtras(e).filter((dia) => dia.data === data) : [])
  const subs = eventos.flatMap((e) => (e.subatividades ?? [])
    .filter((s) => s.data === data && visivel(e))
    .map((s) => ({
      ...e,
      id: `${e.id}:${s.id}`,
      nomeEvento: `${rotuloSubatividade(s.tipo)} · ${e.nomeEvento}`,
      data: s.data,
      horaInicio: s.horaInicio || e.horaInicio,
      horaFim: s.horaFim || e.horaFim,
      localNome: s.localNome || e.localNome,
    })))
  return [...principais, ...extras, ...subs].sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
}

export function rotuloSubatividade(tipo: string): string {
  if (tipo === 'montagem') return 'Montagem'
  if (tipo === 'desmontagem') return 'Desmontagem'
  return 'Ensaio'
}

export function eventosSobrepostos(eventos: Solicitacao[]): boolean {
  const ordenados = [...eventos].sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
  for (let i = 1; i < ordenados.length; i++) {
    if (timeToMinutes(ordenados[i].horaInicio) < timeToMinutes(ordenados[i - 1].horaFim)) return true
  }
  return false
}

export function horarioPelosEventos(eventos: Solicitacao[]): { entrada: string; saida: string } | null {
  if (!eventos.length) return null
  const entrada = eventos.reduce((min, e) => (e.montagemInicio || e.horaInicio) < min ? (e.montagemInicio || e.horaInicio) : min, eventos[0].montagemInicio || eventos[0].horaInicio)
  const saida = eventos.reduce((max, e) => (e.desmontagem || e.horaFim) > max ? (e.desmontagem || e.horaFim) : max, eventos[0].desmontagem || eventos[0].horaFim)
  return { entrada, saida }
}

export function vincularEventoDia(evento: Solicitacao, pessoaId: string, ligar: boolean): string[] {
  const set = new Set(evento.equipeExecucaoIds)
  if (ligar) set.add(pessoaId)
  else set.delete(pessoaId)
  return [...set]
}

export function referenciaHorasMaisMin(data: string): number {
  const dow = diaSemana(data)
  return dow === 0 || dow === 6 ? 8 * 60 : 10 * 60
}

export function hsDiariasMin(reg: Pick<EscalaDia, 'entrada1' | 'saida1' | 'entrada2' | 'saida2' | 'turnoInicio' | 'turnoFim' | 'intervaloMin'>, intervaloPadrao: number): number {
  const e1 = reg.entrada1 || reg.turnoInicio
  const s1 = reg.saida1 || reg.turnoFim
  if (reg.entrada2 && reg.saida2 && e1 && s1) {
    return presencaMin(e1, s1) + presencaMin(reg.entrada2, reg.saida2)
  }
  if (!e1 || !s1) return 0
  const intervalo = reg.intervaloMin ?? intervaloPadrao
  return Math.max(0, presencaMin(e1, s1) - intervalo)
}

export function horasAMaisMin(hsDiarias: number, data: string): number {
  return Math.max(0, hsDiarias - referenciaHorasMaisMin(data))
}

export function he100Min(horasAMais: number, bhLiberadoMin: number): number {
  return Math.max(0, horasAMais - Math.max(0, bhLiberadoMin))
}

export function saidaFinal(reg: EscalaDia): string | undefined {
  return reg.saida2 || reg.saida1 || reg.turnoFim
}

export function entradaInicial(reg: EscalaDia): string | undefined {
  return reg.entrada1 || reg.turnoInicio
}

export function totalDescansoMin(saidaAnterior: string | undefined, entradaAtual: string | undefined): number | null {
  if (!saidaAnterior || !entradaAtual) return null
  const saida = timeToMinutes(saidaAnterior)
  const entrada = timeToMinutes(entradaAtual)
  return (24 * 60 - saida) + entrada
}

export function descansoDoDia(pessoa: Pessoa, data: string, escala: EscalaDia[]): { minutos: number | null; alerta: boolean } {
  const atual = registroEfetivo(pessoa, data, escala)
  if ((atual.status ?? 'folga') !== 'trabalho') return { minutos: null, alerta: false }
  const anterior = addDaysSafe(data, -1)
  const prev = registroEfetivo(pessoa, anterior, escala)
  if ((prev.status ?? 'folga') !== 'trabalho') return { minutos: null, alerta: false }
  const minutos = totalDescansoMin(saidaFinal(prev), entradaInicial(atual))
  return { minutos, alerta: minutos != null && minutos < 11 * 60 }
}

function addDaysSafe(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, (m ?? 1) - 1, (d ?? 1) + days)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function turnoDoHorario(hora: string): TurnoAula {
  const min = timeToMinutes(hora)
  if (min < 12 * 60) return 'manha'
  if (min < 18 * 60) return 'tarde'
  return 'noite'
}

export function conflitoAula(pessoa: Pessoa, data: string, horaInicio: string, horaFim: string): boolean {
  const aulas = pessoa.diasAula ?? []
  if (!aulas.length) return false
  const dow = diaSemana(data)
  const turnos = new Set<TurnoAula>([turnoDoHorario(horaInicio), turnoDoHorario(horaFim)])
  if (timeToMinutes(horaFim) > 18 * 60) turnos.add('noite')
  return aulas.some((a) => a.dia === dow && turnos.has(a.turno))
}

export function bhLiberadoPadraoMin(pessoa: Pessoa, data: string): number {
  if (pessoa.bhLiberadoSabado && diaSemana(data) === 6) return 60
  return 0
}

export function metricasDia2026(pessoa: Pessoa, data: string, escala: EscalaDia[]) {
  const reg = registroEfetivo(pessoa, data, escala)
  const trabalha = (reg.status ?? 'folga') === 'trabalho'
  const hs = trabalha ? hsDiariasMin(reg, pessoa.horarioPadrao.intervaloMin) : 0
  const horasAMais = trabalha ? horasAMaisMin(hs, data) : 0
  const bh = reg.bhLiberadoMin ?? (trabalha ? bhLiberadoPadraoMin(pessoa, data) : 0)
  const descanso = descansoDoDia(pessoa, data, escala)
  return {
    hsDiariasMin: hs,
    horasAMaisMin: horasAMais,
    bhLiberadoMin: bh,
    he100Min: he100Min(horasAMais, bh),
    descansoMin: descanso.minutos,
    alertaDescanso: descanso.alerta,
    registro: reg,
  }
}
