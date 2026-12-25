import { ANTECEDENCIA_MINIMA_DIAS } from '../config/intakeSchema'
import { diffDays, todayISO } from './dates'

export function diasDeAntecedencia(dataIso: string, hoje = todayISO()): number {
  return diffDays(hoje, dataIso)
}

export function precisaAlertaAntecedencia(dataIso: string | undefined, hoje = todayISO()): boolean {
  if (!dataIso || !/^\d{4}-\d{2}-\d{2}$/.test(dataIso)) return false
  return diasDeAntecedencia(dataIso, hoje) < ANTECEDENCIA_MINIMA_DIAS
}

export function datasAdicionaisDoTexto(texto: string | undefined): string[] {
  if (!texto) return []
  const datas: string[] = []
  for (const linha of texto.split(/\n|;/)) {
    const match = linha.match(/(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})/)
    if (!match) continue
    const ano = match[3].length === 2 ? `20${match[3]}` : match[3]
    datas.push(`${ano}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`)
  }
  return datas
}

export function datasComAntecedenciaCurta(datas: Array<string | undefined>, hoje = todayISO()): string[] {
  return [...new Set(datas.filter((data): data is string => precisaAlertaAntecedencia(data, hoje)))]
}
