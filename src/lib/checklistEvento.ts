import type { Pessoa, Solicitacao } from '../types'
import { addDays, startOfWeekMonday } from './dates'

export const CHECKLIST_KEY = 'cordeventos.checklist-notas.v1'

export type TipoRegistroChecklist = 'item' | 'nota'
export type FiltroChecklist = 'semana' | 'meus' | 'evento'

export interface RegistroChecklist {
  id: string
  eventoId: string
  colaboradorId: string
  tipo: TipoRegistroChecklist
  texto: string
  concluido: boolean
  criadoEm: string
}

export interface ArmazenamentoChecklist {
  getItem(chave: string): string | null
  setItem(chave: string, valor: string): void
}

export const CHECKLIST_DEMO: RegistroChecklist[] = [
  {
    id: 'chk-demo-1',
    eventoId: 'sol-12',
    colaboradorId: 'eq-16',
    tipo: 'item',
    texto: 'Levar cabo HDMI 15m',
    concluido: false,
    criadoEm: '2027-08-17T09:00:00.000Z',
  },
  {
    id: 'chk-demo-2',
    eventoId: 'sol-12',
    colaboradorId: 'eq-16',
    tipo: 'nota',
    texto: 'Confirmar microfone sem fio com professor',
    concluido: false,
    criadoEm: '2027-08-17T09:05:00.000Z',
  },
  {
    id: 'chk-demo-3',
    eventoId: 'sol-22',
    colaboradorId: 'eq-16',
    tipo: 'item',
    texto: 'Testar retorno de palco antes das 19h30',
    concluido: true,
    criadoEm: '2027-08-18T11:00:00.000Z',
  },
  {
    id: 'chk-demo-4',
    eventoId: 'sol-11',
    colaboradorId: 'eq-adriano',
    tipo: 'nota',
    texto: 'Checar abertura das portas do Anfiteatro às 18h',
    concluido: false,
    criadoEm: '2027-08-18T15:00:00.000Z',
  },
]

const ouvintes = new Set<() => void>()
let snapshot: RegistroChecklist[] | null = null

export function subscribeChecklist(listener: () => void) {
  ouvintes.add(listener)
  return () => { ouvintes.delete(listener) }
}

export function checklistSnapshot(storage: ArmazenamentoChecklist | null = armazenamentoPadrao()): RegistroChecklist[] {
  if (!snapshot) snapshot = lerChecklist(storage)
  return snapshot
}

function armazenamentoPadrao(): ArmazenamentoChecklist | null {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

export function lerChecklist(storage: ArmazenamentoChecklist | null = armazenamentoPadrao()): RegistroChecklist[] {
  if (!storage) return CHECKLIST_DEMO.map((item) => ({ ...item }))
  try {
    const bruto = storage.getItem(CHECKLIST_KEY)
    if (!bruto) {
      const inicial = CHECKLIST_DEMO.map((item) => ({ ...item }))
      storage.setItem(CHECKLIST_KEY, JSON.stringify(inicial))
      return inicial
    }
    const lista = JSON.parse(bruto) as RegistroChecklist[]
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

export function gravarChecklist(lista: RegistroChecklist[], storage: ArmazenamentoChecklist | null = armazenamentoPadrao()): RegistroChecklist[] {
  storage?.setItem(CHECKLIST_KEY, JSON.stringify(lista))
  snapshot = lista
  ouvintes.forEach((listener) => listener())
  return lista
}

export function reiniciarChecklistDemo(storage: ArmazenamentoChecklist | null = armazenamentoPadrao()): RegistroChecklist[] {
  return gravarChecklist(CHECKLIST_DEMO.map((item) => ({ ...item })), storage)
}

export function adicionarRegistroChecklist(
  entrada: { eventoId: string; colaboradorId: string; tipo: TipoRegistroChecklist; texto: string },
  storage: ArmazenamentoChecklist | null = armazenamentoPadrao(),
  agora = new Date(),
): RegistroChecklist[] {
  const texto = entrada.texto.trim()
  if (!texto || !entrada.eventoId) return lerChecklist(storage)
  const atual = lerChecklist(storage)
  const novo: RegistroChecklist = {
    id: `chk-${agora.getTime()}-${atual.length + 1}`,
    eventoId: entrada.eventoId,
    colaboradorId: entrada.colaboradorId,
    tipo: entrada.tipo,
    texto,
    concluido: false,
    criadoEm: agora.toISOString(),
  }
  return gravarChecklist([...atual, novo], storage)
}

export function alternarItemChecklist(id: string, storage: ArmazenamentoChecklist | null = armazenamentoPadrao()): RegistroChecklist[] {
  const atual = lerChecklist(storage).map((item) => item.id === id && item.tipo === 'item' ? { ...item, concluido: !item.concluido } : item)
  return gravarChecklist(atual, storage)
}

export function removerRegistroChecklist(id: string, storage: ArmazenamentoChecklist | null = armazenamentoPadrao()): RegistroChecklist[] {
  return gravarChecklist(lerChecklist(storage).filter((item) => item.id !== id), storage)
}

export function pessoaEscaladaNoEvento(pessoa: Pessoa, evento: Solicitacao): boolean {
  return evento.equipeExecucaoIds.includes(pessoa.id)
    || evento.produtorResponsavelId === pessoa.id
    || evento.tecnicoResponsavelId === pessoa.id
    || evento.reservaTramitacaoId === pessoa.id
}

export function eventosDaSemana(eventos: Solicitacao[], referencia: string): Solicitacao[] {
  const inicio = startOfWeekMonday(referencia)
  const fim = addDays(inicio, 6)
  return eventos.filter((evento) => evento.status !== 'cancelado' && evento.data >= inicio && evento.data <= fim)
}

export function filtrarChecklist(
  lista: RegistroChecklist[],
  opcoes: {
    filtro: FiltroChecklist
    eventoId?: string
    referencia: string
    pessoa: Pessoa
    eventos: Solicitacao[]
  },
): RegistroChecklist[] {
  const semana = new Set(eventosDaSemana(opcoes.eventos, opcoes.referencia).map((evento) => evento.id))
  const meus = new Set(opcoes.eventos.filter((evento) => pessoaEscaladaNoEvento(opcoes.pessoa, evento)).map((evento) => evento.id))
  return lista.filter((item) => {
    if (opcoes.filtro === 'evento') return Boolean(opcoes.eventoId) && item.eventoId === opcoes.eventoId
    if (!semana.has(item.eventoId)) return false
    if (opcoes.filtro === 'meus') return meus.has(item.eventoId)
    return true
  })
}

export function contagemChecklistEvento(lista: RegistroChecklist[], eventoId: string): { total: number; concluidos: number } {
  const itens = lista.filter((item) => item.eventoId === eventoId && item.tipo === 'item')
  return { total: itens.length, concluidos: itens.filter((item) => item.concluido).length }
}
