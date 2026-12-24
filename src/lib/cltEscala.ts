import { addDays, parseISODate } from './dates'
import { registroEfetivo, statusDoDia } from './jornada'
import type { EscalaDia, Pessoa } from '../types'

export type SexoColaborador = 'M' | 'F'

const MULHERES = new Set([
  'eq-catia',
  'eq-17',
  'eq-04',
  'eq-10',
  'eq-19',
  'eq-07',
  'eq-03',
  'eq-11',
  'eq-poa-p1',
  'eq-poa-p2',
  'eq-poa-p3',
  'eq-poa-p4',
  'eq-poa-est',
  'eq-sol',
])

export const EMAIL_ADRIANO = 'adriano.eventos@unisinos.br'

export function sexoPadraoDaPessoa(pessoa: Pick<Pessoa, 'id' | 'apelido' | 'nome'>): SexoColaborador {
  if (MULHERES.has(pessoa.id)) return 'F'
  const texto = `${pessoa.apelido} ${pessoa.nome}`.toLowerCase()
  if (texto.includes('produtora') || texto.includes('estagiária') || texto.includes('estagiaria')) return 'F'
  return 'M'
}

export function minimoDomingosPadrao(sexo: SexoColaborador): number {
  return sexo === 'F' ? 2 : 1
}

export function completarRegraClt(pessoa: Pessoa): Pessoa {
  const sexo = pessoa.sexo ?? sexoPadraoDaPessoa(pessoa)
  return {
    ...pessoa,
    sexo,
    minDomingosFolgaMes: pessoa.minDomingosFolgaMes ?? minimoDomingosPadrao(sexo),
  }
}

function trabalhou(pessoa: Pessoa, data: string, escala: EscalaDia[]): boolean {
  return statusDoDia(escala.find((d) => d.pessoaId === pessoa.id && d.data === data), pessoa, data) === 'trabalho'
}

export function diasSeguidosAte(pessoa: Pessoa, data: string, escala: EscalaDia[]): number {
  if (!trabalhou(pessoa, data, escala)) return 0
  let total = 1
  let cursor = addDays(data, -1)
  while (trabalhou(pessoa, cursor, escala)) {
    total += 1
    cursor = addDays(cursor, -1)
    if (total > 31) break
  }
  cursor = addDays(data, 1)
  while (trabalhou(pessoa, cursor, escala)) {
    total += 1
    cursor = addDays(cursor, 1)
    if (total > 31) break
  }
  return total
}

export function alertaSeisDiasSeguidos(pessoa: Pessoa, dias: string[], escala: EscalaDia[]): boolean {
  return dias.some((data) => diasSeguidosAte(pessoa, data, escala) >= 6)
}

export function domingosDoMes(referencia: string): string[] {
  const base = parseISODate(referencia)
  const ano = base.getFullYear()
  const mes = base.getMonth()
  const dias: string[] = []
  const cursor = new Date(ano, mes, 1)
  while (cursor.getMonth() === mes) {
    if (cursor.getDay() === 0) {
      const mm = String(mes + 1).padStart(2, '0')
      const dd = String(cursor.getDate()).padStart(2, '0')
      dias.push(`${ano}-${mm}-${dd}`)
    }
    cursor.setDate(cursor.getDate() + 1)
  }
  return dias
}

export function domingoEhFolga(pessoa: Pessoa, data: string, escala: EscalaDia[]): boolean {
  const reg = registroEfetivo(pessoa, data, escala)
  return (reg.status ?? 'folga') !== 'trabalho'
}

export function resumoDomingosMes(pessoa: Pessoa, referencia: string, escala: EscalaDia[]): {
  folgas: number
  total: number
  minimo: number
  abaixo: boolean
} {
  const domingos = domingosDoMes(referencia)
  const folgas = domingos.filter((data) => domingoEhFolga(pessoa, data, escala)).length
  const minimo = pessoa.minDomingosFolgaMes ?? minimoDomingosPadrao(pessoa.sexo ?? sexoPadraoDaPessoa(pessoa))
  return { folgas, total: domingos.length, minimo, abaixo: folgas < minimo }
}

export function textoAbonoFolgaObrigatoria(pessoa: Pessoa, data: string): { assunto: string; corpo: string; mailto: string } {
  const [ano, mes, dia] = data.split('-')
  const dataBr = `${dia}/${mes}/${ano}`
  const assunto = `Abono de folga obrigatória — ${pessoa.apelido} — ${dataBr}`
  const corpo = [
    'Olá, Adriano.',
    '',
    `Solicito o abono da folga obrigatória de ${pessoa.nome} (${pessoa.apelido}) no dia ${dataBr}.`,
    'O código Folga obrigatória não abate o banco de horas deste dia.',
    '',
    'Equipe de Eventos Unisinos',
  ].join('\n')
  const mailto = `mailto:${EMAIL_ADRIANO}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`
  return { assunto, corpo, mailto }
}
