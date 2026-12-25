import { addDays, startOfWeekMonday } from './dates'
import { alertasDaLista } from '../services/alerts'
import {
  avaliar5x2,
  bancoAcumuladoMin,
  bancoSemanaMin,
  eventosDoDia,
  formatMinutos,
  idEventoPai,
  registroEfetivo,
} from './jornada'
import type { AppState, Pessoa, Solicitacao } from '../types'

export const HOJE_OPERACAO = '2027-08-18'

export interface LembreteGestao {
  id: string
  tipo: 'um_a_um' | 'aniversario'
  texto: string
  data: string
}

export function semanaDe(data = HOJE_OPERACAO): string[] {
  const inicio = startOfWeekMonday(data)
  return Array.from({ length: 7 }, (_, i) => addDays(inicio, i))
}

export function minhaEscalaSemana(pessoa: Pessoa, state: AppState, hoje = HOJE_OPERACAO) {
  const dias = semanaDe(hoje)
  return {
    dias: dias.map((data) => {
      const reg = registroEfetivo(pessoa, data, state.escala)
      return {
        data,
        status: reg.status ?? 'folga',
        horario: reg.status === 'trabalho' ? `${reg.entrada1 ?? reg.turnoInicio ?? '—'}–${reg.saida2 ?? reg.saida1 ?? reg.turnoFim ?? '—'}` : 'Folga',
        abrirLocal: Boolean(reg.abrirLocal),
      }
    }),
    cincoxdois: avaliar5x2(pessoa, state.escala, dias),
    bancoSemana: formatMinutos(bancoSemanaMin(pessoa, state.escala, dias)),
    bancoAcumulado: formatMinutos(bancoAcumuladoMin(pessoa, state.escala, hoje)),
  }
}

export function eventosOperacao(pessoa: Pessoa, eventos: Solicitacao[], hoje = HOJE_OPERACAO): Solicitacao[] {
  return eventos
    .filter((evento) => evento.status !== 'cancelado' && evento.data >= hoje)
    .filter((evento) => evento.equipeExecucaoIds.includes(pessoa.id) || evento.tecnicoResponsavelId === pessoa.id)
    .sort((a, b) => `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`))
}

export function eventosProdutor(pessoa: Pessoa, eventos: Solicitacao[]): Solicitacao[] {
  return eventos
    .filter((evento) => evento.produtorResponsavelId === pessoa.id && evento.status !== 'cancelado')
    .sort((a, b) => a.data.localeCompare(b.data))
}

export function pendenciasDoProdutor(pessoa: Pessoa, eventos: Solicitacao[]): { evento: Solicitacao; itens: string[] }[] {
  return eventosProdutor(pessoa, eventos)
    .map((evento) => {
      const itens: string[] = []
      if (['confirmado', 'produtor_definido'].includes(evento.status)) itens.push('Informativo pré-evento')
      if (evento.precisaLimpeza && !evento.limpezaSolicitada) itens.push('Limpeza')
      if (evento.precisaMobiliario && !evento.mobiliarioSolicitado) itens.push('Mobiliário')
      return { evento, itens }
    })
    .filter((item) => item.itens.length > 0)
}

export function filaAguardandoProdutor(eventos: Solicitacao[]): Solicitacao[] {
  return eventos.filter((evento) => evento.status === 'aguardando_produtor').sort((a, b) => a.data.localeCompare(b.data))
}

export function eventosSemOperacaoProximaSemana(state: AppState, hoje = HOJE_OPERACAO): Solicitacao[] {
  const inicio = addDays(startOfWeekMonday(hoje), 7)
  const dias = Array.from({ length: 7 }, (_, i) => addDays(inicio, i))
  const vistos = new Set<string>()
  const lista: Solicitacao[] = []
  for (const dia of dias) {
    for (const item of eventosDoDia(dia, state.solicitacoes)) {
      const pai = state.solicitacoes.find((s) => s.id === idEventoPai(item.id)) ?? item
      if (vistos.has(pai.id)) continue
      if (pai.equipeExecucaoIds.length === 0 && ['confirmado', 'produtor_definido', 'aguardando_produtor'].includes(pai.status)) {
        vistos.add(pai.id)
        lista.push(pai)
      }
    }
  }
  return lista
}

export function alertasHome(state: AppState) {
  const tipos = new Set(['conflito', 'duplicidade', 'relatorio', 'tecnico'])
  return alertasDaLista(state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin, {
    pessoas: state.pessoas,
    escala: state.escala,
    duplicidadesIgnoradas: state.duplicidadesIgnoradas,
  }).filter((alerta) => tipos.has(alerta.tipo))
}

export function feriasAtivas(pessoas: Pessoa[]) {
  return pessoas.filter((pessoa) => pessoa.statusAcesso === 'ferias')
}

export function indicadoresHome(eventos: Solicitacao[], hoje = HOJE_OPERACAO) {
  const mes = hoje.slice(0, 7)
  const doMes = eventos.filter((evento) => evento.data.startsWith(mes) && evento.status !== 'cancelado')
  const concluidos = eventos.filter((evento) => evento.status === 'concluido').length
  const base = eventos.filter((evento) => evento.status !== 'cancelado').length
  return {
    mes: doMes.length,
    sl: doMes.filter((evento) => evento.campus === 'SL').length,
    poa: doMes.filter((evento) => evento.campus === 'POA').length,
    confirmados: doMes.filter((evento) => evento.status === 'confirmado').length,
    conclusao: base ? Math.round((concluidos / base) * 100) : 0,
  }
}

export function chaveLembretes(pessoaId: string): string {
  return `cordeventos-v2-lembretes-${pessoaId}`
}

export function lembretesPadrao(): LembreteGestao[] {
  return [
    { id: 'lem-1', tipo: 'um_a_um', texto: '1:1 com Pamella', data: '2027-08-20' },
    { id: 'lem-2', tipo: 'aniversario', texto: 'Aniversário · Kelly', data: '2027-08-22' },
  ]
}

export function carregarLembretes(pessoaId: string): LembreteGestao[] {
  if (typeof localStorage === 'undefined') return lembretesPadrao()
  try {
    const raw = localStorage.getItem(chaveLembretes(pessoaId))
    if (!raw) return lembretesPadrao()
    return JSON.parse(raw) as LembreteGestao[]
  } catch {
    return lembretesPadrao()
  }
}

export function salvarLembretes(pessoaId: string, lista: LembreteGestao[]): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(chaveLembretes(pessoaId), JSON.stringify(lista))
}
