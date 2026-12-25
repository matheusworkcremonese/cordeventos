import { STATUS_LABEL, type Solicitacao } from '../types'
import { formatDateBR } from './dates'

export interface SugestaoDuplicidade {
  principal: Solicitacao
  duplicado: Solicitacao
  motivo: string
}

export function chaveDuplicidade(idA: string, idB: string): string {
  return [idA, idB].sort().join('|')
}

export function duplicidadeIgnorada(ignoradas: string[] | undefined, idA: string, idB: string): boolean {
  return Boolean(ignoradas?.includes(chaveDuplicidade(idA, idB)))
}

export function pontuacaoCompletude(evento: Solicitacao): number {
  const campos = [
    evento.centroCusto,
    evento.aprovadorCustoNome,
    evento.produtorResponsavelId,
    evento.tecnicoResponsavelId,
    evento.reservaId,
    evento.controleNumero,
    evento.unidade,
    evento.cursoArea,
    evento.localNome && evento.localNome !== 'A definir' ? evento.localNome : '',
    evento.publicoEstimado ? String(evento.publicoEstimado) : '',
    evento.horarioObservacao,
    evento.nivelAcompanhamento,
  ]
  const preenchidos = campos.filter((valor) => Boolean(valor && String(valor).trim())).length
  const equipe = evento.equipeExecucaoIds.length
  const historico = evento.historico.length
  return preenchidos * 10 + equipe * 3 + historico
}

export function sugerirResolucaoDuplicidade(a: Solicitacao, b: Solicitacao): SugestaoDuplicidade {
  const pontosA = pontuacaoCompletude(a)
  const pontosB = pontuacaoCompletude(b)
  let principal = a
  let duplicado = b
  if (pontosB > pontosA) {
    principal = b
    duplicado = a
  } else if (pontosB === pontosA && b.criadoEm < a.criadoEm) {
    principal = b
    duplicado = a
  }
  const motivo = pontosA === pontosB
    ? `Manter o registro mais antigo (${principal.protocolo}) e cancelar o duplicado (${duplicado.protocolo}).`
    : `Manter o registro mais completo (${principal.protocolo}) e cancelar o duplicado (${duplicado.protocolo}).`
  return { principal, duplicado, motivo }
}

export function ignorarAvisoDuplicidade(ignoradas: string[] | undefined, idA: string, idB: string): string[] {
  const chave = chaveDuplicidade(idA, idB)
  if (ignoradas?.includes(chave)) return ignoradas
  return [...(ignoradas ?? []), chave]
}

export function aplicarSugestaoDuplicidade(
  eventos: Solicitacao[],
  principalId: string,
  duplicadoId: string,
  quando: string,
  quem: { id: string; nome: string },
): Solicitacao[] {
  return eventos.map((evento) => {
    if (evento.id !== duplicadoId) return evento
    return {
      ...evento,
      status: 'cancelado',
      atualizadoEm: quando,
      historico: [
        ...evento.historico,
        {
          id: `dup-${duplicadoId}-${quando}`,
          quando,
          quemId: quem.id,
          quemNome: quem.nome,
          acao: 'Duplicidade',
          detalhe: `Cancelado como duplicata de ${principalId}`,
        },
      ],
    }
  })
}

export function textoInformarSolicitante(duplicado: Solicitacao, principal: Solicitacao): {
  assunto: string
  corpo: string
  mailto: string
} {
  const assunto = `Pedido duplicado ${duplicado.protocolo} · ${duplicado.nomeEvento}`
  const corpo = [
    `Olá, ${duplicado.solicitanteNome}.`,
    '',
    `Identificamos que o pedido ${duplicado.protocolo} (${duplicado.nomeEvento}, ${formatDateBR(duplicado.data)}, ${duplicado.horaInicio}–${duplicado.horaFim}, ${duplicado.localNome}) está duplicado.`,
    `Mantivemos o registro ${principal.protocolo} e cancelamos o duplicado.`,
    `Status do registro mantido: ${STATUS_LABEL[principal.status]}.`,
    '',
    'Se precisar de algum ajuste, responda este e-mail.',
    '',
    'CordEventos · Unisinos',
  ].join('\n')
  const mailto = `mailto:${duplicado.solicitanteEmail}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`
  return { assunto, corpo, mailto }
}
