import { LOCAIS_POA, LOCAIS_SL } from '../config/intakeSchema'
import { localPorId, localPorNome } from '../data/catalogs'
import type { IntakeAnswers, Local } from '../types'

export function quantidadeOpcional(valor: unknown): number {
  if (valor === undefined || valor === null || valor === '') return 0
  const numero = Number(valor)
  if (!Number.isFinite(numero) || numero < 0) return 0
  return Math.floor(numero)
}

export function quantidadeInternos(valor: unknown): number {
  return quantidadeOpcional(valor)
}

export function totalPrevistoParticipantes(internos: unknown, externos: unknown): number {
  return quantidadeInternos(internos) + quantidadeOpcional(externos)
}

export function capacidadeDoLocal(local: Pick<Local, 'capacidade'> | undefined | null): number | null {
  if (!local || !Number.isFinite(local.capacidade) || local.capacidade <= 0) return null
  return local.capacidade
}

export function localDoPedido(answers: IntakeAnswers): Local | undefined {
  if (answers.formato === 'Online' || answers.campus === 'Online') return localPorNome('Online')
  const campus = String(answers.campus ?? '')
  const lista = campus === 'Porto Alegre' ? LOCAIS_POA : LOCAIS_SL
  const escolhido = lista.find((item) => item.value === answers.localOficial)
  if (!escolhido || escolhido.value === 'outra') {
    return localPorNome(String(answers.localOutro || ''))
  }
  return localPorNome(escolhido.catalogo)
}

export function capacidadeDoPedido(answers: IntakeAnswers): number | null {
  return capacidadeDoLocal(localDoPedido(answers))
}

export function capacidadePorLocalId(localId: string | undefined): number | null {
  return capacidadeDoLocal(localId ? localPorId(localId) : undefined)
}

export function ultrapassaCapacidade(total: number, capacidade: number | null | undefined): boolean {
  if (!capacidade || capacidade <= 0) return false
  return total > capacidade
}

export function mensagemLotacao(total: number, capacidade: number | null | undefined): string | null {
  if (!ultrapassaCapacidade(total, capacidade) || !capacidade) return null
  return `O público informado (${total}) ultrapassa a capacidade máxima do espaço (${capacidade} lugares). Escolha outro local ou ajuste o público.`
}

export function textoCapacidade(capacidade: number | null | undefined): string | null {
  if (!capacidade || capacidade <= 0) return null
  return `Capacidade do local selecionado: ${capacidade} lugares`
}
