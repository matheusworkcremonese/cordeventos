import { detectarConflitosSala } from '../lib/conflicts'
import { statusDoDia } from '../lib/jornada'
import { solicitanteInformaCentroCusto } from '../lib/workflow'
import { duplicidadeIgnorada } from '../lib/duplicidade'
import { statusLimpezaLocal, TEXTO_LIMPEZA_NECESSARIA } from '../lib/limpezaLocal'
import type { EscalaDia, Pessoa, Solicitacao } from '../types'

export type TipoAlerta =
  | 'relatorio'
  | 'conflito'
  | 'duplicidade'
  | 'limpeza'
  | 'mobiliario'
  | 'aula'
  | 'operacao'
  | 'tecnico'
  | 'montagem'

export interface AlertaEvento {
  id: string
  eventoId: string
  tipo: TipoAlerta
  titulo: string
  detalhe: string
}

export interface ContextoAlertas {
  pessoas?: Pessoa[]
  escala?: EscalaDia[]
  duplicidadesIgnoradas?: string[]
}

const CAMPOS_RELATORIO: { key: keyof Solicitacao | 'localConfirmado'; label: string; falta: (s: Solicitacao) => boolean }[] = [
  { key: 'centroCusto', label: 'Centro de Custo', falta: (s) => !s.centroCusto?.trim() },
  { key: 'aprovadorCustoNome', label: 'Aprovador do custo', falta: (s) => solicitanteInformaCentroCusto(s.tipo) && !s.ehFormatura && !s.aprovadorCustoNome?.trim() },
  { key: 'publicoEstimado', label: 'Público estimado', falta: (s) => !s.publicoEstimado },
  { key: 'tipo', label: 'Tipo de evento', falta: (s) => !s.tipo?.trim() },
  { key: 'cursoArea', label: 'Curso/área', falta: (s) => !s.cursoArea?.trim() },
  { key: 'unidade', label: 'Unidade', falta: (s) => !s.unidade?.trim() },
  { key: 'localConfirmado', label: 'Local confirmado', falta: (s) => !s.localNome?.trim() || s.localNome === 'A definir' },
  { key: 'produtorResponsavelId', label: 'Produtor responsável', falta: (s) => ['produtor_definido', 'confirmado', 'concluido'].includes(s.status) && !s.produtorResponsavelId },
]

export function camposRelatorioFaltando(evento: Solicitacao): string[] {
  if (!['aguardando_produtor', 'produtor_definido', 'confirmado', 'concluido', 'adiado', 'transferido'].includes(evento.status)) return []
  return CAMPOS_RELATORIO.filter((c) => c.falta(evento)).map((c) => c.label)
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function parecido(a: string, b: string): boolean {
  const na = normalizar(a)
  const nb = normalizar(b)
  if (!na || !nb) return false
  if (na === nb) return true
  if (na.includes(nb) || nb.includes(na)) return true
  const sa = new Set(na.split(' '))
  const sb = new Set(nb.split(' '))
  const inter = [...sa].filter((x) => sb.has(x)).length
  return inter >= Math.min(sa.size, sb.size) && inter >= 2
}

export function possiveisDuplicatas(evento: Solicitacao, todos: Solicitacao[], ignoradas?: string[]): Solicitacao[] {
  return todos.filter((outro) => {
    if (outro.id === evento.id || outro.status === 'cancelado' || evento.status === 'cancelado') return false
    if (duplicidadeIgnorada(ignoradas, evento.id, outro.id)) return false
    if (outro.data !== evento.data) return false
    const mesmoTitulo = parecido(evento.nomeEvento, outro.nomeEvento)
    const mesmoPedido = evento.solicitanteEmail === outro.solicitanteEmail && evento.localId === outro.localId && evento.horaInicio === outro.horaInicio
    return mesmoTitulo || mesmoPedido
  })
}

function sugereAula(evento: Solicitacao): boolean {
  if (evento.tipo === 'Atividade de Aula') return true
  const titulo = normalizar(evento.nomeEvento)
  return /\b(liga|aula)\b/.test(titulo)
}

export function alertasDoEvento(
  evento: Solicitacao,
  todos: Solicitacao[],
  bufferMontagemMin: number,
  bufferDesmontagemMin: number,
  ctx: ContextoAlertas = {},
): AlertaEvento[] {
  const alertas: AlertaEvento[] = []
  const faltando = camposRelatorioFaltando(evento)
  if (faltando.length) {
    alertas.push({
      id: `${evento.id}-relatorio`,
      eventoId: evento.id,
      tipo: 'relatorio',
      titulo: 'Campos pendentes para relatório',
      detalhe: faltando.join(', '),
    })
  }
  const conflitos = detectarConflitosSala(todos, bufferMontagemMin, bufferDesmontagemMin)
    .filter((c) => c.aId === evento.id || c.bId === evento.id)
  if (conflitos.length) {
    alertas.push({
      id: `${evento.id}-conflito`,
      eventoId: evento.id,
      tipo: 'conflito',
      titulo: 'Conflito de local/horário',
      detalhe: conflitos[0].motivo,
    })
  }
  const dups = possiveisDuplicatas(evento, todos, ctx.duplicidadesIgnoradas)
  if (dups.length) {
    alertas.push({
      id: `${evento.id}-dup`,
      eventoId: evento.id,
      tipo: 'duplicidade',
      titulo: 'Possível duplicidade',
      detalhe: dups.map((d) => `${d.protocolo} · ${d.nomeEvento}`).join('; '),
    })
  }
  const limpezaLocal = evento.localId ? statusLimpezaLocal(evento.localId, todos, evento) : null
  if ((evento.precisaLimpeza && !evento.limpezaSolicitada) || (limpezaLocal && !limpezaLocal.limpo && limpezaLocal.ultimoEvento)) {
    alertas.push({
      id: `${evento.id}-limpeza`,
      eventoId: evento.id,
      tipo: 'limpeza',
      titulo: limpezaLocal && !limpezaLocal.limpo && limpezaLocal.ultimoEvento ? TEXTO_LIMPEZA_NECESSARIA : 'Limpeza pendente',
      detalhe: limpezaLocal && !limpezaLocal.limpo && limpezaLocal.ultimoEvento
        ? `Não há solicitação de limpeza após o último evento em ${evento.localNome} (${limpezaLocal.ultimoEvento.protocolo}).`
        : 'O espaço precisa de limpeza e a solicitação ainda não foi feita.',
    })
  }
  if (evento.precisaMobiliario && !evento.mobiliarioSolicitado) {
    alertas.push({
      id: `${evento.id}-mobiliario`,
      eventoId: evento.id,
      tipo: 'mobiliario',
      titulo: 'Mobiliário pendente',
      detalhe: 'Há movimentação de mobiliário e a solicitação ainda não foi feita.',
    })
  }
  if (sugereAula(evento) && evento.status !== 'cancelado') {
    alertas.push({
      id: `${evento.id}-aula`,
      eventoId: evento.id,
      tipo: 'aula',
      titulo: 'Atividade de aula ou evento?',
      detalhe: 'Se for atividade de aula, o acompanhamento é só no início e o fechamento fica com a Segurança.',
    })
  }
  if (['confirmado', 'produtor_definido'].includes(evento.status) && evento.equipeExecucaoIds.length === 0) {
    alertas.push({
      id: `${evento.id}-operacao`,
      eventoId: evento.id,
      tipo: 'operacao',
      titulo: 'Evento sem operação no dia',
      detalhe: 'O evento está confirmado ou próximo e ainda não tem quem opera no dia.',
    })
  }
  if (ctx.pessoas && ctx.escala && ['confirmado', 'produtor_definido'].includes(evento.status) && evento.campus !== 'Online') {
    const tecnicos = ctx.pessoas.filter((p) => p.papel === 'tecnico' && p.ativo && (p.campus === evento.campus || p.campus === 'Ambos' || evento.campus === 'Fora da sede'))
    const disponiveis = tecnicos.filter((p) => statusDoDia(ctx.escala!.find((d) => d.pessoaId === p.id && d.data === evento.data), p, evento.data) === 'trabalho')
    if (!disponiveis.length) {
      alertas.push({
        id: `${evento.id}-tecnico`,
        eventoId: evento.id,
        tipo: 'tecnico',
        titulo: 'Sem técnico disponível no campus/dia',
        detalhe: 'Não há técnico em trabalho neste campus e dia. Avaliar contratação de Freelancer.',
      })
    }
  }
  const pediuMontagem = evento.respostas?.precisaMontagem === true || evento.respostas?.precisaMontagem === 'Sim'
  const montagemSemHora = pediuMontagem && !evento.montagemInicio
    || (evento.subatividades ?? []).some((s) => (s.tipo === 'montagem' || s.tipo === 'ensaio') && !s.horaInicio)
  const onetSemHora = Boolean(evento.respostas?.onet) && !evento.montagemInicio && !evento.horaInicio
  if ((montagemSemHora || onetSemHora) && ['confirmado', 'produtor_definido', 'aguardando_produtor'].includes(evento.status)) {
    alertas.push({
      id: `${evento.id}-montagem`,
      eventoId: evento.id,
      tipo: 'montagem',
      titulo: 'Montagem/ONET sem horário definido',
      detalhe: 'Há montagem, ensaio ou ONET sem horário. Defina o horário antes do dia.',
    })
  }
  return alertas
}

export function alertasDaLista(
  eventos: Solicitacao[],
  bufferMontagemMin: number,
  bufferDesmontagemMin: number,
  ctx: ContextoAlertas = {},
): AlertaEvento[] {
  return eventos.flatMap((e) => alertasDoEvento(e, eventos, bufferMontagemMin, bufferDesmontagemMin, ctx))
}
