import type { GuiaApp, Papel, Pessoa } from '../types'
import { GUIAS_APP } from '../types'
import {
  designadoFormaturasPadrao,
  designadoGrandesPadrao,
  organizaEscalaPadrao,
  podeVerBhPadrao,
  podeVerFormatura,
  podeVerGrandesEventos,
  podeVerLocaisTecnica,
} from './visibilidade'
import { completarRegraClt } from './cltEscala'

export function guiasPadrao(papel: Papel): GuiaApp[] {
  if (papel === 'solicitante') return ['solicitar']
  if (papel === 'tecnico') return ['agenda', 'escala', 'locais']
  if (papel === 'gestao_academica') return ['fila', 'agenda']
  if (papel === 'coordenador') return GUIAS_APP.map((g) => g.id)
  if (papel === 'responsavel_escala') return ['solicitar', 'fila', 'agenda', 'escala', 'locais', 'relatorios']
  return ['solicitar', 'fila', 'agenda', 'escala', 'locais', 'relatorios']
}

function guiasDaPessoaBase(pessoa: Pessoa): GuiaApp[] {
  const atuais = pessoa.guiasLiberadas?.length ? [...pessoa.guiasLiberadas] : guiasPadrao(pessoa.papel)
  if (podeVerLocaisTecnica(pessoa) && !atuais.includes('locais') && pessoa.papel !== 'gestao_academica') atuais.push('locais')
  if (podeVerFormatura(pessoa) && !atuais.includes('formaturas')) atuais.push('formaturas')
  if (podeVerGrandesEventos(pessoa) && !atuais.includes('grandes')) atuais.push('grandes')
  return atuais.filter((guia) => {
    if (guia === 'cadastros') return pessoa.papel === 'coordenador'
    if (guia === 'locais') return podeVerLocaisTecnica(pessoa)
    if (guia === 'formaturas') return podeVerFormatura(pessoa)
    if (guia === 'grandes') return podeVerGrandesEventos(pessoa)
    return true
  })
}

export function completarAcesso(
  pessoa: Omit<Pessoa, 'guiasLiberadas' | 'gerenciaAcessos' | 'podeTriar'> & Partial<Pick<Pessoa, 'guiasLiberadas' | 'gerenciaAcessos' | 'podeTriar'>>,
): Pessoa {
  const statusAcesso = pessoa.statusAcesso ?? (pessoa.ativo === false ? 'desligado' : 'ativo')
  const acessoPausado = statusAcesso === 'ferias' || statusAcesso === 'desligado'
  const base: Pessoa = {
    ...pessoa,
    statusAcesso,
    ativo: statusAcesso !== 'desligado' && pessoa.ativo !== false,
    gerenciaAcessos: acessoPausado ? false : (typeof pessoa.gerenciaAcessos === 'boolean' ? pessoa.gerenciaAcessos : pessoa.papel === 'coordenador'),
    podeTriar: acessoPausado ? false : (typeof pessoa.podeTriar === 'boolean' ? pessoa.podeTriar : (pessoa.papel === 'coordenador' || pessoa.papel === 'produtor')),
    podeDefinirProdutor: acessoPausado ? false : pessoa.podeDefinirProdutor,
    podeGerirEscala: acessoPausado ? false : pessoa.podeGerirEscala,
    podeCriar: acessoPausado ? false : pessoa.podeCriar,
    podeEditar: acessoPausado ? false : pessoa.podeEditar,
    organizaEscala: acessoPausado ? false : (typeof pessoa.organizaEscala === 'boolean' ? pessoa.organizaEscala : organizaEscalaPadrao({ ...pessoa, guiasLiberadas: pessoa.guiasLiberadas ?? [] } as Pessoa)),
    podeVerBh: acessoPausado ? false : (typeof pessoa.podeVerBh === 'boolean' ? pessoa.podeVerBh : podeVerBhPadrao({ ...pessoa, guiasLiberadas: pessoa.guiasLiberadas ?? [], organizaEscala: typeof pessoa.organizaEscala === 'boolean' ? pessoa.organizaEscala : organizaEscalaPadrao({ ...pessoa, guiasLiberadas: pessoa.guiasLiberadas ?? [] } as Pessoa) } as Pessoa)),
    designadoFormaturas: acessoPausado ? false : (typeof pessoa.designadoFormaturas === 'boolean' ? pessoa.designadoFormaturas : designadoFormaturasPadrao({ ...pessoa, guiasLiberadas: pessoa.guiasLiberadas ?? [] } as Pessoa)),
    designadoGrandesEventos: acessoPausado ? false : (typeof pessoa.designadoGrandesEventos === 'boolean' ? pessoa.designadoGrandesEventos : designadoGrandesPadrao({ ...pessoa, guiasLiberadas: pessoa.guiasLiberadas ?? [] } as Pessoa)),
    guiasLiberadas: [],
  }
  return completarRegraClt({
    ...base,
    guiasLiberadas: acessoPausado ? [] : guiasDaPessoaBase({ ...base, guiasLiberadas: pessoa.guiasLiberadas ?? [] }),
  })
}

export function guiasDaPessoa(pessoa: Pessoa): GuiaApp[] {
  return completarAcesso(pessoa).guiasLiberadas
}

export function podeAcessarRota(pessoa: Pessoa, pathname: string): boolean {
  if (pathname === '/' || pathname === '') return true
  if (pathname.startsWith('/externo') || pathname.startsWith('/agenda-setores')) return true
  if (pessoa.statusAcesso === 'ferias' || pessoa.statusAcesso === 'desligado') return false
  if (pathname.startsWith('/inicio') || pathname.startsWith('/minha-agenda') || pathname.startsWith('/eventos') || pathname.startsWith('/checklist')) return pessoa.papel !== 'solicitante'
  if (pathname.startsWith('/novo-evento')) return pessoa.papel !== 'solicitante' && pessoa.papel !== 'tecnico'
  if (pathname.startsWith('/evento/')) return pessoa.papel !== 'solicitante'
  if (pathname.startsWith('/equipe/solicitar')) return guiasDaPessoa(pessoa).includes('solicitar')
  if (pathname.startsWith('/solicitar') || pathname.startsWith('/meus-pedidos')) return true
  if (pathname.startsWith('/locais')) return podeVerLocaisTecnica(pessoa)
  if (pathname.startsWith('/formaturas')) return podeVerFormatura(pessoa)
  if (pathname.startsWith('/grandes-eventos')) return podeVerGrandesEventos(pessoa)
  if (pathname.startsWith('/cadastros')) return pessoa.papel === 'coordenador'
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
  const items = GUIAS_APP.filter((g) => g.id !== 'solicitar' && guias.includes(g.id)).map((g) => ({
    to: g.rota,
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
