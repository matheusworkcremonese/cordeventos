import type { Solicitacao, StatusFluxo } from '../types'

export const STATUS_PUBLICO: StatusFluxo[] = ['confirmado', 'cancelado', 'adiado']

export interface EventoSetor {
  id: string
  data: string
  titulo: string
  campus: string
  local: string
  formato: string
  publicoPrevisto: number
  abertura: string
  horarioEvento: string
  montagem: string
  limpeza: boolean
  mobiliario: boolean
  coffee: boolean
  status: 'Confirmado' | 'Cancelado' | 'Adiado'
}

const STATUS_LABEL_PUBLICO: Record<string, EventoSetor['status']> = {
  confirmado: 'Confirmado',
  cancelado: 'Cancelado',
  adiado: 'Adiado',
}

function coffeeDoEvento(evento: Solicitacao): boolean {
  const coffee = evento.respostas?.coffee
  return coffee === true || coffee === 'Sim'
}

export function eventoVisivelParaSetores(evento: Solicitacao): boolean {
  return STATUS_PUBLICO.includes(evento.status)
}

export function eventoParaSetores(evento: Solicitacao): EventoSetor | null {
  if (!eventoVisivelParaSetores(evento)) return null
  const status = STATUS_LABEL_PUBLICO[evento.status]
  if (!status) return null
  return {
    id: evento.id,
    data: evento.data,
    titulo: evento.nomeEvento,
    campus: evento.campus,
    local: evento.localNome,
    formato: evento.formato,
    publicoPrevisto: evento.publicoEstimado,
    abertura: evento.aberturaPortas || '—',
    horarioEvento: `${evento.horaInicio} às ${evento.horaFim}`,
    montagem: evento.montagemInicio || '—',
    limpeza: Boolean(evento.precisaLimpeza),
    mobiliario: Boolean(evento.precisaMobiliario),
    coffee: coffeeDoEvento(evento),
    status,
  }
}

export function agendaParaSetores(eventos: Solicitacao[]): EventoSetor[] {
  return eventos.map(eventoParaSetores).filter((item): item is EventoSetor => Boolean(item))
}

export function filtrarAgendaSetores(
  eventos: EventoSetor[],
  filtros: { campus?: string; busca?: string },
): EventoSetor[] {
  const busca = (filtros.busca ?? '').trim().toLowerCase()
  return eventos.filter((evento) => {
    if (filtros.campus && evento.campus !== filtros.campus) return false
    if (!busca) return true
    return `${evento.titulo} ${evento.local} ${evento.campus}`.toLowerCase().includes(busca)
  })
}

export function textoPublicoSeguro(evento: EventoSetor): string {
  return [
    evento.titulo,
    evento.data,
    evento.horarioEvento,
    evento.campus,
    evento.local,
    evento.formato,
    String(evento.publicoPrevisto),
    evento.status,
  ].join(' ')
}
