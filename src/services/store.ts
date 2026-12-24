import { criarEstadoDemo } from '../data/demoSeed'
import { completarAcesso } from '../lib/acesso'
import { desligarPessoa, encerrarFerias, iniciarFerias, pessoaEfetiva } from '../lib/acessosEquipe'
import { MODELOS_PADRAO } from '../lib/informativos'
import type { AppState, ModeloInformativo, Pessoa, PortaEntrada, Solicitacao } from '../types'

const KEY = 'cordeventos-v2-state-v4'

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
    if (!parsed.pessoas?.[0]?.horarioPadrao || !parsed.pessoas?.[0]?.guiasLiberadas || !parsed.modelosInformativo?.length || !parsed.dataFechamentoBanco) {
      return criarEstadoDemo()
    }
    return {
      ...parsed,
      pessoas: parsed.pessoas.map((p) => completarAcesso(p)),
      modelosInformativo: parsed.modelosInformativo?.length ? parsed.modelosInformativo : MODELOS_PADRAO,
      dataFechamentoBanco: parsed.dataFechamentoBanco || '2027-04-30',
      diasBloqueadosBanco: parsed.diasBloqueadosBanco ?? [],
      portaEntrada: parsed.portaEntrada ?? 'equipe',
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
  persist()
}

export function setSessao(id: string) {
  state = { ...state, sessaoId: id, portaEntrada: 'equipe' }
  persist()
}

export function setPortaEntrada(porta: PortaEntrada) {
  state = { ...state, portaEntrada: porta }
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
  state = {
    ...state,
    solicitacoes: exists ? state.solicitacoes.map((s) => (s.id === sol.id ? sol : s)) : [sol, ...state.solicitacoes],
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

export function proximoProtocolo(): string {
  const n = state.solicitacoes.length + 1
  return `CE-2027-${String(n).padStart(4, '0')}`
}
