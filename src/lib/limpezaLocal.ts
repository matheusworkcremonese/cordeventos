import type { Solicitacao } from '../types'

export const TEXTO_LOCAL_LIMPO = 'Local limpo pós-último evento'
export const TEXTO_LIMPEZA_NECESSARIA = 'Necessária solicitação de limpeza'

export interface StatusLimpezaLocal {
  localId: string
  ultimoEvento: Solicitacao | null
  limpo: boolean
  indicador: string | null
}

function instanteFim(evento: Solicitacao): string {
  return `${evento.data}T${evento.horaFim || '23:59'}`
}

function instanteInicio(evento: Pick<Solicitacao, 'data' | 'horaInicio'>): string {
  return `${evento.data}T${evento.horaInicio || '00:00'}`
}

export function eventosDoLocal(localId: string, eventos: Solicitacao[]): Solicitacao[] {
  return eventos.filter((evento) => evento.localId === localId && evento.status !== 'cancelado')
}

export function ultimoEventoDoLocal(
  localId: string,
  eventos: Solicitacao[],
  antesDe?: string,
): Solicitacao | null {
  const lista = eventosDoLocal(localId, eventos)
    .filter((evento) => !antesDe || instanteFim(evento) < antesDe)
    .slice()
    .sort((a, b) => instanteFim(b).localeCompare(instanteFim(a)))
  return lista[0] ?? null
}

export function limpezaSolicitadaAposEvento(evento: Solicitacao): boolean {
  return Boolean(evento.limpezaSolicitada)
}

export function quandoLimpezaAposEvento(evento: Solicitacao, quando: string): string {
  const fim = instanteFim(evento)
  return quando >= fim ? quando : `${fim}:00`
}

export function statusLimpezaLocal(
  localId: string,
  eventos: Solicitacao[],
  referencia?: Pick<Solicitacao, 'id' | 'data' | 'horaInicio'>,
): StatusLimpezaLocal {
  const antesDe = referencia ? instanteInicio(referencia) : undefined
  const candidatos = referencia
    ? eventos.filter((evento) => evento.id !== referencia.id)
    : eventos
  const ultimoEvento = ultimoEventoDoLocal(localId, candidatos, antesDe)
  if (!ultimoEvento) {
    return { localId, ultimoEvento: null, limpo: true, indicador: null }
  }
  const limpo = limpezaSolicitadaAposEvento(ultimoEvento)
  return {
    localId,
    ultimoEvento,
    limpo,
    indicador: limpo ? TEXTO_LOCAL_LIMPO : TEXTO_LIMPEZA_NECESSARIA,
  }
}

export function marcarLimpezaAposUltimoEvento(
  eventos: Solicitacao[],
  localId: string,
  quando: string,
  referencia?: Pick<Solicitacao, 'id' | 'data' | 'horaInicio'>,
): Solicitacao[] {
  const status = statusLimpezaLocal(localId, eventos, referencia)
  if (!status.ultimoEvento) return eventos
  return eventos.map((evento) => (
    evento.id === status.ultimoEvento?.id
      ? {
        ...evento,
        precisaLimpeza: true,
        limpezaSolicitada: true,
        limpezaSolicitadaEm: quandoLimpezaAposEvento(status.ultimoEvento, quando),
      }
      : evento
  ))
}
