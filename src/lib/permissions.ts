import type { Papel, Pessoa, Solicitacao, StatusFluxo } from '../types'

export function podeVerFila(papel: Papel, status: StatusFluxo): boolean {
  if (papel === 'coordenador') return true
  if (papel === 'solicitante') return false
  if (papel === 'tecnico') return status === 'confirmado' || status === 'produtor_definido' || status === 'concluido'
  if (papel === 'gestao_academica') return status === 'aguardando_gestao_academica' || status === 'devolvido'
  if (papel === 'produtor') return status !== 'solicitado'
  if (papel === 'responsavel_escala') return true
  return false
}

export function podeTriar(pessoa: Pessoa): boolean {
  return pessoa.podeTriar || pessoa.papel === 'coordenador' || pessoa.papel === 'produtor'
}

export function podeAprovarGestao(pessoa: Pessoa): boolean {
  return pessoa.papel === 'coordenador' || pessoa.papel === 'gestao_academica'
}

export function podeDefinirProdutor(pessoa: Pessoa): boolean {
  if (pessoa.statusAcesso === 'ferias' || pessoa.statusAcesso === 'desligado' || pessoa.ativo === false) return false
  return pessoa.papel === 'coordenador' || pessoa.podeDefinirProdutor
}

export function podeGerirEscala(pessoa: Pessoa): boolean {
  if (pessoa.statusAcesso === 'ferias' || pessoa.statusAcesso === 'desligado' || pessoa.ativo === false) return false
  return pessoa.papel === 'coordenador' || pessoa.podeGerirEscala || pessoa.papel === 'responsavel_escala'
}

export function podeCriarEvento(pessoa: Pessoa): boolean {
  return pessoa.papel !== 'tecnico' && pessoa.papel !== 'solicitante' && pessoa.papel !== 'gestao_academica' && pessoa.podeCriar
}

export function podeVerCadastros(pessoa: Pessoa): boolean {
  if (pessoa.statusAcesso === 'ferias' || pessoa.statusAcesso === 'desligado' || pessoa.ativo === false) return false
  return pessoa.papel === 'coordenador'
}

export function solicitacoesVisiveis(pessoa: Pessoa, lista: Solicitacao[]): Solicitacao[] {
  if (pessoa.papel === 'solicitante') return lista.filter((s) => s.solicitanteId === pessoa.id)
  if (pessoa.papel === 'gestao_academica') {
    return lista.filter((s) => s.status === 'aguardando_gestao_academica' || s.status === 'devolvido' || s.status === 'aguardando_produtor')
  }
  if (pessoa.papel === 'tecnico') {
    return lista.filter((s) => ['confirmado', 'produtor_definido', 'concluido', 'adiado', 'transferido'].includes(s.status))
  }
  return lista
}

export function navParaPapel(papel: Papel): { to: string; label: string }[] {
  if (papel === 'solicitante') {
    return [
      { to: '/solicitar', label: 'Solicitar' },
      { to: '/meus-pedidos', label: 'Meus pedidos' },
    ]
  }
  if (papel === 'tecnico') {
    return [
      { to: '/agenda', label: 'Agenda' },
      { to: '/escala', label: 'Escala' },
    ]
  }
  if (papel === 'gestao_academica') {
    return [
      { to: '/fila', label: 'Fila / Fluxo' },
      { to: '/agenda', label: 'Agenda' },
    ]
  }
  const items = [
    { to: '/solicitar', label: 'Solicitar' },
    { to: '/fila', label: 'Fila / Fluxo' },
    { to: '/agenda', label: 'Agenda' },
    { to: '/escala', label: 'Escala' },
    { to: '/relatorios', label: 'Relatórios' },
  ]
  if (papel === 'coordenador') items.push({ to: '/cadastros', label: 'Gestão / Acessos' })
  return items
}
