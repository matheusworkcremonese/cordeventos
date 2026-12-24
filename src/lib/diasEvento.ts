import type { DiaEvento, Solicitacao, SubatividadeEvento } from '../types'

export function diasDoEvento(evento: Solicitacao): DiaEvento[] {
  const principal: DiaEvento = {
    id: `${evento.id}-dia-principal`,
    data: evento.data,
    horaInicio: evento.horaInicio,
    horaFim: evento.horaFim,
    observacao: evento.horarioObservacao,
  }
  const extras = (evento.diasExtras ?? []).filter((dia) => dia.data && dia.data !== evento.data)
  return [principal, ...extras]
}

export function eventoOcorreEm(evento: Solicitacao, data: string): boolean {
  return diasDoEvento(evento).some((dia) => dia.data === data)
    || (evento.subatividades ?? []).some((sub) => sub.data === data)
}

export function adicionarDiaExtra(evento: Solicitacao, dia: Omit<DiaEvento, 'id'> & { id?: string }): DiaEvento[] {
  const novo: DiaEvento = {
    id: dia.id ?? `dia-${Date.now()}`,
    data: dia.data,
    horaInicio: dia.horaInicio,
    horaFim: dia.horaFim,
    observacao: dia.observacao,
  }
  return [...(evento.diasExtras ?? []), novo]
}

export function atualizarDiaExtra(dias: DiaEvento[] | undefined, id: string, patch: Partial<DiaEvento>): DiaEvento[] {
  return (dias ?? []).map((dia) => (dia.id === id ? { ...dia, ...patch } : dia))
}

export function removerDiaExtra(dias: DiaEvento[] | undefined, id: string): DiaEvento[] {
  return (dias ?? []).filter((dia) => dia.id !== id)
}

export function removerSubatividade(lista: SubatividadeEvento[] | undefined, id: string): SubatividadeEvento[] {
  return (lista ?? []).filter((item) => item.id !== id)
}

export function ocorrenciasExtras(evento: Solicitacao): Solicitacao[] {
  return (evento.diasExtras ?? [])
    .filter((dia) => dia.data && dia.data !== evento.data)
    .map((dia) => ({
      ...evento,
      id: `${evento.id}:dia:${dia.id}`,
      data: dia.data,
      horaInicio: dia.horaInicio || evento.horaInicio,
      horaFim: dia.horaFim || evento.horaFim,
      horarioObservacao: dia.observacao || evento.horarioObservacao,
    }))
}
