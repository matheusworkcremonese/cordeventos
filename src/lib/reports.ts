import { MESES } from './dates'
import type { Pessoa, Solicitacao } from '../types'
import { cargasContinuasDoProdutor } from './scheduleSuggestion'

export interface RelatorioResumo {
  total: number
  porMes: { mes: string; quantidade: number }[]
  porCampus: { chave: string; quantidade: number }[]
  porStatus: { chave: string; quantidade: number }[]
  porTipo: { chave: string; quantidade: number }[]
  porLocal: { chave: string; quantidade: number }[]
  porCentroCusto: { chave: string; quantidade: number }[]
  cargaEquipe: { nome: string; eventos: number; altaAtencao: number }[]
}

function countBy(items: string[]): { chave: string; quantidade: number }[] {
  const map = new Map<string, number>()
  for (const item of items) map.set(item || '—', (map.get(item || '—') ?? 0) + 1)
  return [...map.entries()].map(([chave, quantidade]) => ({ chave, quantidade })).sort((a, b) => b.quantidade - a.quantidade)
}

export function montarRelatorio(eventos: Solicitacao[], pessoas: Pessoa[], ano: number, mes?: number): RelatorioResumo {
  const filtrados = eventos.filter((e) => {
    if (e.status === 'cancelado') return false
    const [y, m] = e.data.split('-').map(Number)
    if (y !== ano) return false
    if (mes && m !== mes) return false
    return true
  })

  const porMes = MESES.map((mesNome, idx) => ({
    mes: mesNome,
    quantidade: eventos.filter((e) => e.status !== 'cancelado' && e.data.startsWith(`${ano}-${String(idx + 1).padStart(2, '0')}`)).length,
  }))

  const cargaEquipe = pessoas
    .filter((p) => p.papel === 'produtor' || p.papel === 'tecnico' || p.papel === 'responsavel_escala')
    .map((p) => {
      const eventosPessoa = filtrados.filter((e) => e.produtorResponsavelId === p.id || e.equipeExecucaoIds.includes(p.id))
      const alta = filtrados.filter((e) => e.produtorResponsavelId === p.id && e.nivelAtencao === 'alta').length
      return { nome: p.apelido, eventos: eventosPessoa.length, altaAtencao: alta }
    })
    .filter((x) => x.eventos > 0 || x.altaAtencao > 0)
    .sort((a, b) => b.eventos - a.eventos)

  return {
    total: filtrados.length,
    porMes,
    porCampus: countBy(filtrados.map((e) => e.campus)),
    porStatus: countBy(filtrados.map((e) => e.status)),
    porTipo: countBy(filtrados.map((e) => e.tipo)),
    porLocal: countBy(filtrados.map((e) => e.localNome)).slice(0, 12),
    porCentroCusto: countBy(filtrados.map((e) => e.centroCusto || 'Não informado')),
    cargaEquipe,
  }
}

export function linhasExportacao(resumo: RelatorioResumo): Record<string, string | number>[] {
  const linhas: Record<string, string | number>[] = [{ Indicador: 'Total de eventos', Valor: resumo.total }]
  resumo.porMes.forEach((m) => linhas.push({ Indicador: `Mês: ${m.mes}`, Valor: m.quantidade }))
  resumo.porCampus.forEach((m) => linhas.push({ Indicador: `Campus: ${m.chave}`, Valor: m.quantidade }))
  resumo.porStatus.forEach((m) => linhas.push({ Indicador: `Status: ${m.chave}`, Valor: m.quantidade }))
  resumo.porTipo.forEach((m) => linhas.push({ Indicador: `Tipo: ${m.chave}`, Valor: m.quantidade }))
  resumo.cargaEquipe.forEach((m) => linhas.push({ Indicador: `Carga: ${m.nome}`, Valor: `${m.eventos} ev. / ${m.altaAtencao} alta atenção` }))
  return linhas
}

export function pessoaTemCargaAltaHoje(pessoaId: string, data: string, eventos: Solicitacao[]): boolean {
  return cargasContinuasDoProdutor(pessoaId, data, eventos).some((c) => c.nivel === 'alta')
}
