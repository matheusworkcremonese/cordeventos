import { formatDateBR } from './dates'
import { textoFornecedores } from './fornecedores'
import type { Solicitacao } from '../types'

export const EMAIL_GACAD = 'gacad-adm@unisinos.br'

function texto(valor: unknown, fallback = '—'): string {
  if (valor === undefined || valor === null || valor === '') return fallback
  if (Array.isArray(valor)) return valor.length ? valor.map((item) => typeof item === 'string' ? item : JSON.stringify(item)).join('; ') : fallback
  return String(valor)
}

export function idReservaExibido(evento: Pick<Solicitacao, 'reservaId' | 'protocolo'>): string {
  return evento.reservaId?.trim() || evento.protocolo
}

export function montarEmailGestaoAcademica(evento: Solicitacao): { assunto: string; corpo: string; mailto: string; para: string } {
  const id = idReservaExibido(evento)
  const respostas = evento.formularioOficial ?? evento.respostas ?? {}
  const assunto = `[${id}] Eventos Unisinos - Solicitação de reserva de espaço - ${evento.nomeEvento} - ${evento.localNome}`
  const corpo = [
    `Boa tarde, colegas. @Gerência Acadêmica Administrativa segue orçamento da reserva para o dia ${formatDateBR(evento.data)} referente ao evento: ${evento.nomeEvento}. Aguardo aprovação e CC para confirmação do evento.`,
    '',
    'Dados do Solicitante',
    `Nome: ${evento.solicitanteNome}`,
    `E-mail: ${evento.solicitanteEmail}`,
    `Telefone: ${texto(respostas.telefone)}`,
    `Unidade: ${evento.unidadeResponsavel || evento.unidade || '—'}`,
    '',
    'Responsável',
    `Envolvimento: ${texto(respostas.envolvimento)}`,
    `Organizador: ${texto(respostas.organizadorNome, evento.solicitanteNome)}`,
    `Promoção: ${evento.promocao || texto(respostas.promocao)}`,
    '',
    'Local',
    `Campus: ${evento.campus}`,
    `Local: ${evento.localNome}`,
    `Formato: ${evento.formato}`,
    '',
    'Equipamentos',
    `Equipamento externo: ${texto(respostas.equipamentoExterno)}${respostas.equipamentosExternosQuais ? ` · ${texto(respostas.equipamentosExternosQuais)}` : ''}`,
    `Equipamentos 220v: ${texto(respostas.equipamentosEletricos220)}${respostas.equipamentosEletricosQuais ? ` · ${texto(respostas.equipamentosEletricosQuais)}` : ''}`,
    '',
    'Dados do Evento',
    `Nome: ${evento.nomeEvento}`,
    `Data: ${formatDateBR(evento.data)}`,
    `Horário: ${evento.horaInicio} às ${evento.horaFim}`,
    `Abertura da sala: ${evento.aberturaPortas || texto(respostas.aberturaSala)}`,
    `Público estimado: ${evento.publicoEstimado}`,
    `Participantes internos: ${evento.participantesInternos ?? '—'}`,
    `Participantes externos: ${evento.participantesExternos ?? 0}`,
    `Tipo: ${evento.tipo}${evento.ehFormatura ? ' · Formatura' : ''}`,
    '',
    'Montagem/Desmontagem',
    `Montagem: ${evento.montagemInicio || texto(respostas.horaMontagem)}`,
    `Desmontagem: ${evento.desmontagem || texto(respostas.horaDesmontagem)}`,
    '',
    'Descrição',
    texto(respostas.descricao, evento.horarioObservacao || '—'),
    '',
    'Fornecedores',
    texto(textoFornecedores(respostas.fornecedores ?? evento.fornecedores) || respostas.fornecedoresTexto),
    '',
    'Site/Certificação/Necessidades',
    `Site: ${evento.criarSite ? 'Sim' : 'Não'}`,
    `Inscrições: ${evento.temInscricao ? 'Sim' : texto(respostas.eventoInscricoes)}`,
    `Certificado: ${texto(respostas.emissaoCertificado)}`,
    `Orçamento/contratação: ${texto(respostas.necessidadeOrcamento)}${respostas.descricaoOrcamento ? ` · ${texto(respostas.descricaoOrcamento)}` : ''}`,
    `Divulgação: ${texto(respostas.pecasDivulgacao)}`,
  ].join('\n')
  const mailto = `mailto:${EMAIL_GACAD}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`
  return { assunto, corpo, mailto, para: EMAIL_GACAD }
}
