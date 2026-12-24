import { formatDateBR } from './dates'
import type { ModeloInformativo, Pessoa, Solicitacao } from '../types'

export const MODELOS_PADRAO: ModeloInformativo[] = [
  {
    id: 'mod-confirmacao',
    nome: 'Confirmação de Data e Local ao Solicitante',
    assunto: 'Confirmação: {{titulo}} em {{data}}',
    corpo: 'Olá, {{solicitante}}.\n\nConfirmamos data e local do evento {{titulo}}.\nData: {{data}}\nHorário: {{horario}}\nLocal: {{local}}\nCampus: {{campus}}\n\nEquipe de Eventos Unisinos',
  },
  {
    id: 'mod-gestao',
    nome: 'Envio para Gestão Acadêmica (Centro de Custo)',
    assunto: 'Aprovação e Centro de Custo — {{titulo}}',
    corpo: 'Prezada Gestão Acadêmica,\n\nSegue para aprovação o evento {{titulo}} ({{tipo}}), solicitado por {{solicitante}}.\nData: {{data}} · {{horario}}\nLocal: {{local}}\nCurso/área: {{curso}}\nUnidade: {{unidade}}\n\nPedimos o registro do Centro de Custo.\n\nEquipe de Eventos Unisinos',
  },
  {
    id: 'mod-limpeza',
    nome: 'Solicitação de Limpeza do Espaço',
    assunto: 'Limpeza — {{titulo}} em {{data}}',
    corpo: 'Solicitamos limpeza do espaço para o evento {{titulo}}.\nData: {{data}}\nHorário: {{horario}}\nLocal: {{local}}\nPúblico estimado: {{publico}}\nObservação: {{limpeza_obs}}\n\nEquipe de Eventos Unisinos',
  },
  {
    id: 'mod-mobiliario',
    nome: 'Solicitação de Movimentação de Mobiliário',
    assunto: 'Mobiliário — {{titulo}} em {{data}}',
    corpo: 'Solicitamos movimentação de mobiliário para o evento {{titulo}}.\nData: {{data}}\nHorário: {{horario}}\nLocal: {{local}}\nObservação: {{mobiliario_obs}}\n\nEquipe de Eventos Unisinos',
  },
  {
    id: 'mod-produtor',
    nome: 'Definição de Produtor Responsável',
    assunto: 'Produtor responsável — {{titulo}}',
    corpo: 'O evento {{titulo}} ({{data}}, {{local}}) ficou sob responsabilidade de {{produtor}}.\nSolicitante: {{solicitante}}\nCentro de Custo: {{centro_custo}}\n\nEquipe de Eventos Unisinos',
  },
  {
    id: 'mod-geral',
    nome: 'Informativo Geral Pré-Evento',
    assunto: 'Informativo pré-evento — {{titulo}}',
    corpo: 'Informativo do evento {{titulo}}.\nData: {{data}}\nHorário: {{horario}}\nLocal: {{local}}\nSolicitante: {{solicitante}}\nProdutor responsável: {{produtor}}\nCentro de Custo: {{centro_custo}}\nPúblico: {{publico}}\n\nEquipe de Eventos Unisinos',
  },
]

export function variaveisEvento(evento: Solicitacao, pessoas: Pessoa[]): Record<string, string> {
  const produtor = pessoas.find((p) => p.id === evento.produtorResponsavelId)?.nome ?? 'A definir'
  return {
    titulo: evento.nomeEvento,
    data: formatDateBR(evento.data),
    horario: `${evento.horaInicio} às ${evento.horaFim}`,
    local: evento.localNome,
    campus: evento.campus,
    solicitante: evento.solicitanteNome,
    centro_custo: evento.centroCusto || 'A definir',
    produtor,
    tipo: evento.tipo,
    curso: evento.cursoArea || '—',
    unidade: evento.unidade || '—',
    publico: String(evento.publicoEstimado || '—'),
    limpeza_obs: evento.limpezaObs || '—',
    mobiliario_obs: evento.mobiliarioObs || '—',
    protocolo: evento.protocolo,
  }
}

export function renderizarModelo(texto: string, vars: Record<string, string>): string {
  return texto.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_, chave: string) => vars[chave] ?? '')
}

export function montarInformativo(modelo: ModeloInformativo, evento: Solicitacao, pessoas: Pessoa[]) {
  const vars = variaveisEvento(evento, pessoas)
  return {
    assunto: renderizarModelo(modelo.assunto, vars),
    corpo: renderizarModelo(modelo.corpo, vars),
  }
}
