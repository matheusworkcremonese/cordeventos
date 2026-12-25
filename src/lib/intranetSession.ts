export const MFA_DEMO = '123456'
export const INATIVIDADE_MS = 15 * 60 * 1000

const CHAVE_RASCUNHO = 'cordeventos.intranet.rascunho.'
const CHAVE_SESSAO = 'cordeventos.intranet.sessao'

export interface Armazenamento {
  getItem(chave: string): string | null
  setItem(chave: string, valor: string): void
  removeItem(chave: string): void
}

export interface RascunhoIntranet {
  chave: string
  rota: string
  dados: unknown
  salvoEm: string
}

export interface EstadoSessaoIntranet {
  expirada: boolean
  rota: string
  ultimaAtividade: number
  rascunhoSalvo: boolean
}

function armazenamentoPadrao(): Armazenamento | null {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

export function salvarRascunho(
  chave: string,
  rota: string,
  dados: unknown,
  storage: Armazenamento | null = armazenamentoPadrao(),
  agora = new Date(),
): RascunhoIntranet | null {
  if (!storage) return null
  const rascunho: RascunhoIntranet = { chave, rota, dados, salvoEm: agora.toISOString() }
  storage.setItem(CHAVE_RASCUNHO + chave, JSON.stringify(rascunho))
  const sessao = lerEstadoSessao(storage)
  gravarEstadoSessao({ ...sessao, rota, rascunhoSalvo: true, ultimaAtividade: agora.getTime() }, storage)
  return rascunho
}

export function lerRascunho(chave: string, storage: Armazenamento | null = armazenamentoPadrao()): RascunhoIntranet | null {
  if (!storage) return null
  try {
    const bruto = storage.getItem(CHAVE_RASCUNHO + chave)
    if (!bruto) return null
    return JSON.parse(bruto) as RascunhoIntranet
  } catch {
    return null
  }
}

export function limparRascunho(chave: string, storage: Armazenamento | null = armazenamentoPadrao()): void {
  storage?.removeItem(CHAVE_RASCUNHO + chave)
}

export function lerEstadoSessao(storage: Armazenamento | null = armazenamentoPadrao()): EstadoSessaoIntranet {
  const vazio: EstadoSessaoIntranet = { expirada: false, rota: '/inicio', ultimaAtividade: Date.now(), rascunhoSalvo: false }
  if (!storage) return vazio
  try {
    const bruto = storage.getItem(CHAVE_SESSAO)
    if (!bruto) return vazio
    return { ...vazio, ...JSON.parse(bruto) as EstadoSessaoIntranet }
  } catch {
    return vazio
  }
}

export function gravarEstadoSessao(estado: EstadoSessaoIntranet, storage: Armazenamento | null = armazenamentoPadrao()): void {
  storage?.setItem(CHAVE_SESSAO, JSON.stringify(estado))
}

export function registrarAtividade(rota: string, storage: Armazenamento | null = armazenamentoPadrao(), agora = Date.now()): EstadoSessaoIntranet {
  const atual = lerEstadoSessao(storage)
  if (atual.expirada) return atual
  const proximo = { ...atual, rota, ultimaAtividade: agora }
  gravarEstadoSessao(proximo, storage)
  return proximo
}

export function sessaoExpirouPorInatividade(estado: EstadoSessaoIntranet, agora = Date.now(), limite = INATIVIDADE_MS): boolean {
  return agora - estado.ultimaAtividade >= limite
}

export function expirarSessaoIntranet(rota: string, storage: Armazenamento | null = armazenamentoPadrao(), agora = Date.now()): EstadoSessaoIntranet {
  const atual = lerEstadoSessao(storage)
  const proximo: EstadoSessaoIntranet = {
    ...atual,
    expirada: true,
    rota: rota || atual.rota,
    ultimaAtividade: agora,
    rascunhoSalvo: true,
  }
  gravarEstadoSessao(proximo, storage)
  return proximo
}

export function reconectarIntranetMfa(
  codigo: string,
  storage: Armazenamento | null = armazenamentoPadrao(),
  agora = Date.now(),
): { ok: boolean; rota: string; rascunho: RascunhoIntranet | null } {
  const atual = lerEstadoSessao(storage)
  if (codigo.trim() !== MFA_DEMO) return { ok: false, rota: atual.rota, rascunho: null }
  const proximo: EstadoSessaoIntranet = { ...atual, expirada: false, ultimaAtividade: agora }
  gravarEstadoSessao(proximo, storage)
  const chave = chaveRascunhoDaRota(atual.rota)
  return { ok: true, rota: atual.rota, rascunho: chave ? lerRascunho(chave, storage) : null }
}

export function chaveRascunhoDaRota(rota: string): string | null {
  if (rota.startsWith('/solicitar') || rota.startsWith('/equipe/solicitar')) return 'solicitar'
  if (rota.startsWith('/externo')) return 'externo'
  if (rota.startsWith('/novo-evento')) return 'novo-evento'
  if (rota.startsWith('/evento/')) return `evento:${rota.slice('/evento/'.length)}`
  if (rota.startsWith('/escala')) return 'escala'
  return null
}
