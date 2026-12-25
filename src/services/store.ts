import { criarEstadoDemo } from '../data/demoSeed'
import { fichaLocalPadrao } from '../data/locaisInfo'
import { localPorId } from '../data/catalogs'
import { completarAcesso } from '../lib/acesso'
import { desligarPessoa, encerrarFerias, iniciarFerias, pessoaEfetiva } from '../lib/acessosEquipe'
import { aplicarSugestaoDuplicidade, ignorarAvisoDuplicidade, sugerirResolucaoDuplicidade } from '../lib/duplicidade'
import { completarFormando } from '../lib/formandos'
import { MODELOS_PADRAO } from '../lib/informativos'
import { marcarLimpezaAposUltimoEvento } from '../lib/limpezaLocal'
import { normalizarItemRider } from '../lib/riderVoltagem'
import { aplicarAlocacaoEquipe, aplicarRemocaoEquipe, type PapelEquipeEvento } from '../lib/equipeEvento'
import type { AppState, ControleFormatura, ControleGrandeEvento, FichaLocal, ModeloInformativo, Pessoa, Solicitacao } from '../types'
import { reiniciarChecklistDemo } from '../lib/checklistEvento'

const KEY = 'cordeventos-v2-state-v6'

export function isDemoMode(): boolean {
  const flag = import.meta.env.VITE_DEMO_MODE
  if (flag === 'false' || flag === '0') return false
  if (flag === 'true' || flag === '1') return true
  return !import.meta.env.VITE_SUPABASE_URL
}

export function appOrigin(): string {
  return import.meta.env.VITE_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '')
}

export function supabasePublicKey(): string | undefined {
  return import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
}

function completarReservas(lista: Solicitacao[]): Solicitacao[] {
  const usados = new Set(lista.map((item) => item.reservaId).filter((id): id is string => Boolean(id)))
  const numeros = lista.map((item) => Number(item.reservaId)).filter((n) => Number.isFinite(n) && n > 0)
  let proximo = Math.max(1366, (numeros.length ? Math.max(...numeros) : 1365) + 1)
  return lista.map((item) => {
    if (item.reservaId) return item
    while (usados.has(String(proximo))) proximo += 1
    const reservaId = String(proximo)
    usados.add(reservaId)
    proximo += 1
    return { ...item, reservaId }
  })
}

function load(): AppState {
  if (typeof localStorage === 'undefined') return criarEstadoDemo()
  const raw = localStorage.getItem(KEY)
  if (!raw) {
    const seed = criarEstadoDemo()
    localStorage.setItem(KEY, JSON.stringify(seed))
    return seed
  }
  try {
    const parsed = JSON.parse(raw) as AppState
    const fichasSalvas = parsed.fichasLocal
    if (!parsed.pessoas?.[0]?.horarioPadrao || !parsed.pessoas?.[0]?.guiasLiberadas || !parsed.modelosInformativo?.length || !parsed.dataFechamentoBanco) {
      const seed = criarEstadoDemo()
      return { ...seed, fichasLocal: fichasSalvas?.length ? fichasSalvas : seed.fichasLocal }
    }
    return {
      ...parsed,
      pessoas: parsed.pessoas.map((p) => completarAcesso(p)),
      solicitacoes: completarReservas(parsed.solicitacoes ?? []),
      modelosInformativo: parsed.modelosInformativo?.length ? parsed.modelosInformativo : MODELOS_PADRAO,
      dataFechamentoBanco: parsed.dataFechamentoBanco || '2027-04-30',
      diasBloqueadosBanco: parsed.diasBloqueadosBanco ?? [],
      portaEntrada: 'equipe',
      fichasLocal: (fichasSalvas ?? criarEstadoDemo().fichasLocal).map((ficha) => {
        const local = localPorId(ficha.localId)
        const riderItens = (ficha.riderItens?.length ? ficha.riderItens : (local ? fichaLocalPadrao(local).riderItens : []))?.map((item) => normalizarItemRider(item))
        return { ...ficha, riderItens }
      }),
      formaturas: (parsed.formaturas ?? criarEstadoDemo().formaturas).map((item) => ({
        ...item,
        formandos: item.formandos.map((formando) => completarFormando(formando)),
      })),
      grandesEventos: parsed.grandesEventos ?? criarEstadoDemo().grandesEventos,
      locaisRemovidos: parsed.locaisRemovidos ?? [],
      duplicidadesIgnoradas: parsed.duplicidadesIgnoradas ?? [],
    }
  } catch {
    return criarEstadoDemo()
  }
}

let state: AppState = load()
const listeners = new Set<() => void>()

function persist() {
  if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

export function getState(): AppState {
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function resetDemo() {
  state = criarEstadoDemo()
  reiniciarChecklistDemo()
  persist()
}

export function setSessao(id: string) {
  state = { ...state, sessaoId: id, portaEntrada: 'equipe' }
  persist()
}

export function sessaoAtual(): Pessoa {
  const base = completarAcesso(state.pessoas.find((p) => p.id === state.sessaoId) ?? state.pessoas[0])
  return pessoaEfetiva(base, state.pessoas)
}

export function atualizarPessoa(id: string, patch: Partial<Pessoa>) {
  state = { ...state, pessoas: state.pessoas.map((p) => (p.id === id ? completarAcesso({ ...p, ...patch }) : p)) }
  persist()
}

export function colocarEmFerias(pessoaId: string, dados: { inicio: string; fim: string; delegadoParaId: string }) {
  state = { ...state, pessoas: iniciarFerias(state.pessoas, pessoaId, dados).map((p) => completarAcesso(p)) }
  persist()
}

export function restaurarFerias(pessoaId: string) {
  state = { ...state, pessoas: encerrarFerias(state.pessoas, pessoaId).map((p) => completarAcesso(p)) }
  persist()
}

export function revogarAcesso(pessoaId: string) {
  state = { ...state, pessoas: desligarPessoa(state.pessoas, pessoaId).map((p) => completarAcesso(p)) }
  persist()
}

export function adicionarPessoa(pessoa: Pessoa) {
  state = { ...state, pessoas: [...state.pessoas, completarAcesso(pessoa)] }
  persist()
}

export function atualizarModelo(id: string, patch: Partial<ModeloInformativo>) {
  state = {
    ...state,
    modelosInformativo: state.modelosInformativo.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  }
  persist()
}

export function salvarSolicitacao(sol: Solicitacao) {
  const exists = state.solicitacoes.some((s) => s.id === sol.id)
  const gravar = sol.reservaId ? sol : { ...sol, reservaId: proximoIdReserva() }
  state = {
    ...state,
    solicitacoes: exists ? state.solicitacoes.map((s) => (s.id === sol.id ? gravar : s)) : [gravar, ...state.solicitacoes],
  }
  persist()
}

export function atualizarSolicitacao(id: string, patch: Partial<Solicitacao>, historico?: Solicitacao['historico'][number]) {
  state = {
    ...state,
    solicitacoes: state.solicitacoes.map((s) => {
      if (s.id !== id) return s
      return {
        ...s,
        ...patch,
        atualizadoEm: new Date().toISOString(),
        historico: historico ? [...s.historico, historico] : s.historico,
      }
    }),
  }
  persist()
}

export function setBuffers(montagem: number, desmontagem: number) {
  state = { ...state, bufferMontagemMin: montagem, bufferDesmontagemMin: desmontagem }
  persist()
}

export function upsertEscala(dia: AppState['escala'][number]) {
  const exists = state.escala.some((d) => d.id === dia.id || (d.pessoaId === dia.pessoaId && d.data === dia.data))
  state = {
    ...state,
    escala: exists
      ? state.escala.map((d) => (d.pessoaId === dia.pessoaId && d.data === dia.data ? { ...d, ...dia } : d))
      : [...state.escala, dia],
  }
  persist()
}

export function atualizarFichaLocal(localId: string, patch: Partial<FichaLocal>) {
  const atual = state.fichasLocal.find((f) => f.localId === localId)
  const fichasLocal = atual
    ? state.fichasLocal.map((f) => (f.localId === localId ? { ...f, ...patch } : f))
    : [...state.fichasLocal, { localId, rider: '', estoque: [], manutencao: [], mobiliario: [], relatorios: [], ...patch }]
  state = { ...state, fichasLocal }
  persist()
}

export function atualizarFormatura(solicitacaoId: string, patch: Partial<ControleFormatura>) {
  const atual = state.formaturas.find((f) => f.solicitacaoId === solicitacaoId)
  const formaturas = atual
    ? state.formaturas.map((f) => (f.solicitacaoId === solicitacaoId ? { ...f, ...patch } : f))
    : [...state.formaturas, {
      solicitacaoId,
      musicas: { entrada: '', juramento: '', colacao: '', saida: '', responsavelEdicao: '' },
      cerimonial: { roteiro: '', mestreCerimonias: '', mesaAutoridades: '' },
      entrada: { ordemChamada: '', protocolo: '' },
      homenagem: { homenageados: '', placas: '', falas: '' },
      formandos: [],
      ...patch,
    }]
  state = { ...state, formaturas }
  persist()
}

export function removerLocal(localId: string) {
  const atuais = state.locaisRemovidos ?? []
  if (atuais.includes(localId)) return
  state = { ...state, locaisRemovidos: [...atuais, localId] }
  persist()
}

export function ignorarDuplicidade(idA: string, idB: string) {
  state = { ...state, duplicidadesIgnoradas: ignorarAvisoDuplicidade(state.duplicidadesIgnoradas, idA, idB) }
  persist()
}

export function resolverDuplicidade(idA: string, idB: string, quem: Pessoa) {
  const a = state.solicitacoes.find((item) => item.id === idA)
  const b = state.solicitacoes.find((item) => item.id === idB)
  if (!a || !b) return null
  const sugestao = sugerirResolucaoDuplicidade(a, b)
  const quando = new Date().toISOString()
  state = {
    ...state,
    solicitacoes: aplicarSugestaoDuplicidade(state.solicitacoes, sugestao.principal.id, sugestao.duplicado.id, quando, quem),
    duplicidadesIgnoradas: ignorarAvisoDuplicidade(state.duplicidadesIgnoradas, idA, idB),
  }
  persist()
  return sugestao
}

export function marcarLimpezaDoLocal(localId: string, referencia?: Pick<Solicitacao, 'id' | 'data' | 'horaInicio'>) {
  state = {
    ...state,
    solicitacoes: marcarLimpezaAposUltimoEvento(state.solicitacoes, localId, new Date().toISOString(), referencia),
  }
  persist()
}

export function alocarPessoaNoEvento(eventoId: string, pessoaId: string, papel: PapelEquipeEvento, quem: Pessoa) {
  const evento = state.solicitacoes.find((item) => item.id === eventoId)
  const pessoa = state.pessoas.find((item) => item.id === pessoaId)
  if (!evento || !pessoa) return
  atualizarSolicitacao(eventoId, aplicarAlocacaoEquipe(evento, pessoa, papel), {
    id: crypto.randomUUID(),
    quando: new Date().toISOString(),
    quemId: quem.id,
    quemNome: quem.nome,
    acao: papel === 'tecnico' ? 'Técnico' : 'Produtor',
    detalhe: `${pessoa.apelido} alocado no evento`,
  })
  const dia = getState().escala.find((item) => item.pessoaId === pessoaId && item.data === evento.data)
  if (dia) {
    upsertEscala({ ...dia, eventoIds: Array.from(new Set([...(dia.eventoIds ?? []), eventoId])) })
  }
}

export function removerPessoaDoEvento(eventoId: string, pessoaId: string, papel: PapelEquipeEvento, quem: Pessoa) {
  const evento = getState().solicitacoes.find((item) => item.id === eventoId)
  const pessoa = getState().pessoas.find((item) => item.id === pessoaId)
  if (!evento || !pessoa) return
  atualizarSolicitacao(eventoId, aplicarRemocaoEquipe(evento, pessoaId, papel, getState().pessoas), {
    id: crypto.randomUUID(),
    quando: new Date().toISOString(),
    quemId: quem.id,
    quemNome: quem.nome,
    acao: papel === 'tecnico' ? 'Técnico' : 'Produtor',
    detalhe: `${pessoa.apelido} removido do evento`,
  })
  const dia = getState().escala.find((item) => item.pessoaId === pessoaId && item.data === evento.data)
  if (dia?.eventoIds?.includes(eventoId)) {
    upsertEscala({ ...dia, eventoIds: dia.eventoIds.filter((id) => id !== eventoId) })
  }
}

export function alocarTecnicoNoEvento(eventoId: string, tecnicoId: string, quem: Pessoa) {
  alocarPessoaNoEvento(eventoId, tecnicoId, 'tecnico', quem)
}

export function removerTecnicoDoEvento(eventoId: string, tecnicoId: string, quem: Pessoa) {
  removerPessoaDoEvento(eventoId, tecnicoId, 'tecnico', quem)
}

export function atualizarGrandeEvento(solicitacaoId: string, patch: Partial<ControleGrandeEvento>) {
  const atual = state.grandesEventos.find((f) => f.solicitacaoId === solicitacaoId)
  const grandesEventos = atual
    ? state.grandesEventos.map((f) => (f.solicitacaoId === solicitacaoId ? { ...f, ...patch } : f))
    : [...state.grandesEventos, { solicitacaoId, orcamentos: [], rms: [], emails: [], ...patch }]
  state = { ...state, grandesEventos }
  persist()
}

export function proximoProtocolo(): string {
  const n = state.solicitacoes.length + 1
  return `CE-2027-${String(n).padStart(4, '0')}`
}

export function proximoIdReserva(): string {
  const numeros = state.solicitacoes
    .map((item) => Number(item.reservaId))
    .filter((n) => Number.isFinite(n) && n > 0)
  const maior = numeros.length ? Math.max(...numeros) : 1365
  return String(Math.max(maior + 1, 1366))
}
