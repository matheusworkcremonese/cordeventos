import type { GuiaApp, Papel, Pessoa } from '../types'
import { GUIAS_APP } from '../types'

export function guiasPadrao(papel: Papel): GuiaApp[] {
  if (papel === 'solicitante') return ['solicitar']
  if (papel === 'tecnico') return ['agenda', 'escala']
  if (papel === 'gestao_academica') return ['fila', 'agenda']
  if (papel === 'coordenador') return GUIAS_APP.map((g) => g.id)
  if (papel === 'responsavel_escala') return ['solicitar', 'fila', 'agenda', 'escala', 'relatorios']
  return ['solicitar', 'fila', 'agenda', 'escala', 'relatorios']
}

export function completarAcesso(
  pessoa: Omit<Pessoa, 'guiasLiberadas' | 'gerenciaAcessos' | 'podeTriar'> & Partial<Pick<Pessoa, 'guiasLiberadas' | 'gerenciaAcessos' | 'podeTriar'>>,
): Pessoa {
  const statusAcesso = pessoa.statusAcesso ?? (pessoa.ativo === false ? 'desligado' : 'ativo')
  const acessoPausado = statusAcesso === 'ferias' || statusAcesso === 'desligado'
  return {
    ...pessoa,
    statusAcesso,
    ativo: statusAcesso !== 'desligado' && pessoa.ativo !== false,
    guiasLiberadas: acessoPausado ? [] : (pessoa.guiasLiberadas?.length ? pessoa.guiasLiberadas : guiasPadrao(pessoa.papel)),
    gerenciaAcessos: acessoPausado ? false : (typeof pessoa.gerenciaAcessos === 'boolean' ? pessoa.gerenciaAcessos : pessoa.papel === 'coordenador'),
    podeTriar: acessoPausado ? false : (typeof pessoa.podeTriar === 'boolean' ? pessoa.podeTriar : (pessoa.papel === 'coordenador' || pessoa.papel === 'produtor')),
    podeDefinirProdutor: acessoPausado ? false : pessoa.podeDefinirProdutor,
    podeGerirEscala: acessoPausado ? false : pessoa.podeGerirEscala,
    podeCriar: acessoPausado ? false : pessoa.podeCriar,
    podeEditar: acessoPausado ? false : pessoa.podeEditar,
  }
}

export function guiasDaPessoa(pessoa: Pessoa): GuiaApp[] {
  return completarAcesso(pessoa).guiasLiberadas
}

export function podeAcessarRota(pessoa: Pessoa, pathname: string): boolean {
  if (pathname === '/' || pathname === '') return true
  if (pathname.startsWith('/externo') || pathname.startsWith('/agenda-setores')) return true
  if (pessoa.statusAcesso === 'ferias' || pessoa.statusAcesso === 'desligado') return false
  if (pathname.startsWith('/inicio')) return pessoa.papel !== 'solicitante'
  if (pathname.startsWith('/equipe/solicitar')) return guiasDaPessoa(pessoa).includes('solicitar')
  if (pathname.startsWith('/solicitar') || pathname.startsWith('/meus-pedidos')) return true
  const guia = GUIAS_APP.find((g) => pathname.startsWith(g.rota))
  if (!guia) return true
  return guiasDaPessoa(pessoa).includes(guia.id)
}

export function navDaPessoa(pessoa: Pessoa): { to: string; label: string }[] {
  const guias = guiasDaPessoa(pessoa)
  if (pessoa.papel === 'solicitante') {
    return [
      { to: '/solicitar', label: 'Solicitar' },
      { to: '/meus-pedidos', label: 'Meus pedidos' },
    ]
  }
  const items = GUIAS_APP.filter((g) => guias.includes(g.id)).map((g) => ({
    to: g.id === 'solicitar' ? '/equipe/solicitar' : g.rota,
    label: g.label,
  }))
  return [{ to: '/inicio', label: 'Início' }, ...items]
}

export function rotuloDemo(pessoa: Pessoa): string {
  if (pessoa.papel === 'solicitante') return 'Solicitante (Intranet)'
  if (pessoa.podeTriar && pessoa.papel === 'produtor' && pessoa.apelido === 'Jonas') return 'Triagem'
  if (pessoa.papel === 'coordenador') return 'Coordenador/Gestor'
  return pessoa.apelido
}
