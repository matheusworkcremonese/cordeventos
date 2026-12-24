import { localPorId } from '../data/catalogs'
import { timeToMinutes } from './dates'
import type { Solicitacao } from '../types'

export interface IntervaloOcupacao {
  data: string
  localId: string
  inicioMin: number
  fimMin: number
}

export interface ConflitoSala {
  aId: string
  bId: string
  localId: string
  data: string
  motivo: string
}

const IGNORAR_STATUS = new Set(['cancelado'])

export function intervaloEfetivo(
  evento: Pick<Solicitacao, 'data' | 'localId' | 'horaInicio' | 'horaFim' | 'montagemInicio' | 'desmontagem'>,
  bufferMontagemMin: number,
  bufferDesmontagemMin: number,
): IntervaloOcupacao {
  const inicioBase = timeToMinutes(evento.montagemInicio || evento.horaInicio, timeToMinutes(evento.horaInicio, 8 * 60))
  const fimBase = timeToMinutes(evento.desmontagem || evento.horaFim, timeToMinutes(evento.horaFim, 18 * 60))
  return {
    data: evento.data,
    localId: evento.localId,
    inicioMin: Math.max(0, inicioBase - bufferMontagemMin),
    fimMin: Math.min(24 * 60, fimBase + bufferDesmontagemMin),
  }
}

export function intervalosSobrepostos(a: IntervaloOcupacao, b: IntervaloOcupacao): boolean {
  if (a.data !== b.data || a.localId !== b.localId) return false
  return a.inicioMin < b.fimMin && b.inicioMin < a.fimMin
}

export function localIgnoraConflito(localId: string): boolean {
  const local = localPorId(localId)
  if (!local) return false
  return local.ignoraConflito
}

export function detectarConflitosSala(
  eventos: Solicitacao[],
  bufferMontagemMin: number,
  bufferDesmontagemMin: number,
): ConflitoSala[] {
  const ativos = eventos.filter((e) => !IGNORAR_STATUS.has(e.status) && !localIgnoraConflito(e.localId))
  const conflitos: ConflitoSala[] = []
  for (let i = 0; i < ativos.length; i++) {
    for (let j = i + 1; j < ativos.length; j++) {
      const a = ativos[i]
      const b = ativos[j]
      const ia = intervaloEfetivo(a, bufferMontagemMin, bufferDesmontagemMin)
      const ib = intervaloEfetivo(b, bufferMontagemMin, bufferDesmontagemMin)
      if (intervalosSobrepostos(ia, ib)) {
        conflitos.push({
          aId: a.id,
          bId: b.id,
          localId: a.localId,
          data: a.data,
          motivo: `Sobreposição em ${a.localNome} incluindo buffer de montagem/desmontagem (${bufferMontagemMin}/${bufferDesmontagemMin} min).`,
        })
      }
    }
  }
  return conflitos
}

export function eventoConflitaCom(
  candidato: Pick<Solicitacao, 'id' | 'data' | 'localId' | 'localNome' | 'horaInicio' | 'horaFim' | 'montagemInicio' | 'desmontagem' | 'status'>,
  existentes: Solicitacao[],
  bufferMontagemMin: number,
  bufferDesmontagemMin: number,
): Solicitacao[] {
  if (localIgnoraConflito(candidato.localId) || candidato.status === 'cancelado') return []
  const ic = intervaloEfetivo(candidato, bufferMontagemMin, bufferDesmontagemMin)
  return existentes.filter((e) => {
    if (e.id === candidato.id || e.status === 'cancelado' || localIgnoraConflito(e.localId)) return false
    return intervalosSobrepostos(ic, intervaloEfetivo(e, bufferMontagemMin, bufferDesmontagemMin))
  })
}

export function recomendarSalas(opts: {
  campus: string
  publico: number
  data: string
  horaInicio: string
  horaFim: string
  montagemInicio?: string
  desmontagem?: string
  locais: { id: string; nome: string; campus: string; capacidade: number; ativo: boolean; ignoraConflito: boolean }[]
  existentes: Solicitacao[]
  bufferMontagemMin: number
  bufferDesmontagemMin: number
}): { livres: typeof opts.locais; ocupadas: { local: (typeof opts.locais)[number]; motivo: string }[] } {
  const livres: typeof opts.locais = []
  const ocupadas: { local: (typeof opts.locais)[number]; motivo: string }[] = []
  for (const local of opts.locais) {
    if (!local.ativo || local.nome === 'A definir') continue
    const campusOk = local.campus === 'Ambos' || local.campus === opts.campus || opts.campus === 'Online' || local.campus === 'Online'
    if (!campusOk) continue
    if (opts.publico > 0 && local.capacidade > 0 && local.capacidade < opts.publico) {
      ocupadas.push({ local, motivo: `Capacidade ${local.capacidade} abaixo do público ${opts.publico}` })
      continue
    }
    const candidato = {
      id: '__novo__',
      data: opts.data,
      localId: local.id,
      localNome: local.nome,
      horaInicio: opts.horaInicio,
      horaFim: opts.horaFim,
      montagemInicio: opts.montagemInicio,
      desmontagem: opts.desmontagem,
      status: 'solicitado' as const,
    }
    const hits = eventoConflitaCom(candidato, opts.existentes, opts.bufferMontagemMin, opts.bufferDesmontagemMin)
    if (hits.length) {
      ocupadas.push({ local, motivo: `Ocupado: ${hits[0].nomeEvento}` })
    } else {
      livres.push(local)
    }
  }
  livres.sort((a, b) => a.capacidade - b.capacidade)
  return { livres, ocupadas }
}
