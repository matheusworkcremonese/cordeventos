import { tipoPorNome } from '../data/catalogs'
import { eventoAcademicoSemCc, unidadeAcademica } from './centroCustoUnidade'
import type { AprovacaoTipo, Solicitacao, StatusFluxo, TipoEvento } from '../types'

export function regraAprovacao(tipoNome: string): AprovacaoTipo {
  const tipo = tipoPorNome(tipoNome)
  return tipo?.aprovacao ?? 'solicitante'
}

export function exigeGestaoAcademica(tipoNome: string): boolean {
  return regraAprovacao(tipoNome) === 'gestao_academica'
}

export function exigeGestaoAcademicaEvento(s: { tipo: string; ehFormatura?: boolean }): boolean {
  return exigeGestaoAcademica(s.tipo) || Boolean(s.ehFormatura)
}

export function solicitanteInformaCentroCusto(tipoNome: string): boolean {
  return regraAprovacao(tipoNome) === 'solicitante'
}

export function defaultsAtencao(tipoNome: string, ehFormatura = false): Pick<TipoEvento, 'nivelAtencaoPadrao' | 'janelaAntesPadrao' | 'janelaDepoisPadrao'> {
  if (ehFormatura || tipoNome === 'Formatura') {
    return { nivelAtencaoPadrao: 'alta', janelaAntesPadrao: 14, janelaDepoisPadrao: 3 }
  }
  const tipo = tipoPorNome(tipoNome)
  return {
    nivelAtencaoPadrao: tipo?.nivelAtencaoPadrao ?? 'normal',
    janelaAntesPadrao: tipo?.janelaAntesPadrao ?? 1,
    janelaDepoisPadrao: tipo?.janelaDepoisPadrao ?? 0,
  }
}

export function proximoStatusAposTriagem(tipoNome: string, ehFormatura = false): StatusFluxo {
  return exigeGestaoAcademica(tipoNome) || ehFormatura ? 'aguardando_gestao_academica' : 'aguardando_produtor'
}

export function eventoSegueGestaoAcademica(s: Pick<Solicitacao, 'tipo' | 'ehFormatura' | 'unidade' | 'unidadeResponsavel' | 'centroCusto'>): boolean {
  if (s.centroCusto?.trim()) return false
  if (unidadeAcademica(s.unidadeResponsavel || s.unidade) || eventoAcademicoSemCc(s)) return true
  return exigeGestaoAcademicaEvento(s)
}

export function validarCentroCustoSolicitante(s: Pick<Solicitacao, 'tipo' | 'centroCusto' | 'aprovadorCustoNome' | 'aprovadorCustoEmail'>): string | null {
  if (!solicitanteInformaCentroCusto(s.tipo)) return null
  if (!s.centroCusto?.trim()) return 'Informe o Centro de Custo que será utilizado.'
  if (!s.aprovadorCustoNome?.trim()) return 'Informe quem está aprovando esse custo.'
  if (!s.aprovadorCustoEmail?.trim()) return 'Informe o e-mail de quem aprova o custo.'
  return null
}

export function validarAprovacaoAcademica(centroCusto: string | undefined): string | null {
  if (!centroCusto?.trim()) return 'A Gestão Acadêmica precisa registrar o Centro de Custo aprovado.'
  return null
}

export const FILAS: { status: StatusFluxo; titulo: string }[] = [
  { status: 'solicitado', titulo: 'Solicitado' },
  { status: 'em_triagem', titulo: 'Em Triagem' },
  { status: 'aguardando_gestao_academica', titulo: 'Aguardando Gestão Acadêmica' },
  { status: 'aguardando_produtor', titulo: 'Aguardando Produtor(a)' },
  { status: 'produtor_definido', titulo: 'Produtor Definido' },
  { status: 'confirmado', titulo: 'Confirmado' },
  { status: 'devolvido', titulo: 'Devolvido' },
  { status: 'adiado', titulo: 'Adiado' },
  { status: 'transferido', titulo: 'Transferido' },
  { status: 'cancelado', titulo: 'Cancelado' },
]

export function transicoesPermitidas(status: StatusFluxo, tipo: string): StatusFluxo[] {
  switch (status) {
    case 'solicitado':
      return ['em_triagem', 'cancelado']
    case 'em_triagem':
      return [proximoStatusAposTriagem(tipo), 'devolvido', 'cancelado']
    case 'aguardando_gestao_academica':
      return ['aguardando_produtor', 'devolvido', 'cancelado']
    case 'aguardando_produtor':
      return ['produtor_definido', 'devolvido', 'cancelado']
    case 'produtor_definido':
      return ['confirmado', 'adiado', 'cancelado']
    case 'confirmado':
      return ['concluido', 'adiado', 'transferido', 'cancelado']
    case 'devolvido':
      return ['solicitado', 'cancelado']
    case 'adiado':
      return ['confirmado', 'transferido', 'cancelado']
    case 'transferido':
      return ['confirmado', 'cancelado']
    default:
      return []
  }
}
