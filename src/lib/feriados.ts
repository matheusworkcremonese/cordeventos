import catalogsJson from '../data/catalogs.json'
import type { Campus, Feriado } from '../types'

const feriados = (catalogsJson as { feriados: Feriado[] }).feriados

export function abrangenciaCampus(feriado: Feriado): 'todos' | 'SL' | 'POA' {
  const raw = String(feriado.abrangencia || '').toLowerCase()
  if (raw === 'poa' || raw.includes('poa') || raw.includes('porto alegre')) return 'POA'
  if (raw === 'sl' || raw.includes(' sl') || raw.includes('são leopoldo') || raw.includes('sao leopoldo') || raw.includes('municipal sl')) return 'SL'
  return 'todos'
}

export function feriadoNoCampus(data: string, campus?: Campus | ''): Feriado | undefined {
  const feriado = feriados.find((f) => f.data === data)
  if (!feriado) return undefined
  const abrangencia = abrangenciaCampus(feriado)
  if (!campus || campus === 'Online' || campus === 'Fora da sede' || campus === 'Ambos') return feriado
  if (abrangencia === 'todos' || abrangencia === campus) return feriado
  return undefined
}

export function feriadoEm(data: string, campus?: Campus | ''): Feriado | undefined {
  return feriadoNoCampus(data, campus)
}
