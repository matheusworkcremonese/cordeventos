export type TelaPorta =
  | 'inicio'
  | 'solicitar'
  | 'meus-pedidos'
  | 'equipe-solicitar'
  | 'externo'
  | 'agenda-setores'
  | 'equipe'

export function normalizarPath(pathname: string): string {
  const semHash = pathname.replace(/^#/, '')
  if (!semHash || semHash === '/') return '/'
  return semHash.startsWith('/') ? semHash : `/${semHash}`
}

export function telaDaRota(pathname: string): TelaPorta {
  const path = normalizarPath(pathname)
  if (path === '/' || path === '/inicio') return 'inicio'
  if (path === '/solicitar' || path.startsWith('/solicitar/')) return 'solicitar'
  if (path === '/meus-pedidos' || path.startsWith('/meus-pedidos/')) return 'meus-pedidos'
  if (path === '/equipe/solicitar' || path.startsWith('/equipe/solicitar/')) return 'equipe-solicitar'
  if (path === '/externo' || path.startsWith('/externo/')) return 'externo'
  if (path === '/agenda-setores' || path.startsWith('/agenda-setores/')) return 'agenda-setores'
  return 'equipe'
}

export function destinoDaRota(pathname: string): string {
  const tela = telaDaRota(pathname)
  if (tela === 'inicio') return '/inicio'
  if (tela === 'solicitar') return '/solicitar'
  if (tela === 'meus-pedidos') return '/meus-pedidos'
  if (tela === 'equipe-solicitar') return '/equipe/solicitar'
  if (tela === 'externo') return '/externo'
  if (tela === 'agenda-setores') return '/agenda-setores'
  return normalizarPath(pathname)
}

export function portaPersistidaNaoRedireciona(portaSalva: string | undefined, pathname: string): string {
  void portaSalva
  return destinoDaRota(pathname)
}
