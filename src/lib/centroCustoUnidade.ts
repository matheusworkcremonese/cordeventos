import type { IntakeAnswers, Solicitacao } from '../types'

export const UNIDADES_CC_DIRETO = ['TI Corporativa', 'UNITEC', 'DMR', 'DAPF', 'Reitoria', 'Procuradoria'] as const
export const UNIDADES_ACADEMICAS = ['DGRAD', 'DPPGI', 'DEC'] as const

function textoUnidade(unidade: string | undefined): string {
  return (unidade ?? '').trim()
}

export function unidadeExigeCcDireto(unidade: string | undefined): boolean {
  const texto = textoUnidade(unidade)
  if (!texto) return false
  return UNIDADES_CC_DIRETO.some((item) => (
    texto === item
    || texto.startsWith(`${item} `)
    || texto.startsWith(`${item} -`)
    || texto.includes(item)
  )) || texto === 'REITORIA'
}

export function unidadeAcademica(unidade: string | undefined): boolean {
  const texto = textoUnidade(unidade)
  if (!texto) return false
  return UNIDADES_ACADEMICAS.some((item) => texto === item || texto.startsWith(`${item} `) || texto.startsWith(`${item} -`) || texto.includes(item))
}

export function exigeCcDiretoNasRespostas(answers: IntakeAnswers): boolean {
  return unidadeExigeCcDireto(String(answers.unidadeResponsavel ?? ''))
}

export function eventoAcademicoSemCc(evento: Pick<Solicitacao, 'unidade' | 'unidadeResponsavel' | 'centroCusto'>): boolean {
  const unidade = evento.unidadeResponsavel || evento.unidade
  return unidadeAcademica(unidade) && !evento.centroCusto?.trim()
}
