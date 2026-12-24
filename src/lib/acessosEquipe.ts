import type { AcessoAntesFerias, GuiaApp, Pessoa, PortaEntrada } from '../types'
import { completarAcesso } from './acesso'

export const PORTA_EXTERNO = 'porta-externo'
export const PORTA_SETOR = 'porta-setor'

export function portaDaRota(pathname: string): PortaEntrada | null {
  if (pathname === '/externo' || pathname.startsWith('/externo/')) return 'externo'
  if (pathname === '/agenda-setores' || pathname.startsWith('/agenda-setores/')) return 'setor'
  return null
}

export function rotaPermitidaNaPorta(porta: PortaEntrada, pathname: string): boolean {
  if (porta === 'externo') return portaDaRota(pathname) === 'externo'
  if (porta === 'setor') return portaDaRota(pathname) === 'setor'
  return portaDaRota(pathname) === null
}

export function statusDe(pessoa: Pessoa): NonNullable<Pessoa['statusAcesso']> {
  if (pessoa.statusAcesso) return pessoa.statusAcesso
  return pessoa.ativo === false ? 'desligado' : 'ativo'
}

function snapshot(pessoa: Pessoa): AcessoAntesFerias {
  return {
    guiasLiberadas: [...pessoa.guiasLiberadas],
    podeDefinirProdutor: pessoa.podeDefinirProdutor,
    podeGerirEscala: pessoa.podeGerirEscala,
    podeTriar: pessoa.podeTriar,
    gerenciaAcessos: pessoa.gerenciaAcessos,
    podeCriar: pessoa.podeCriar,
    podeEditar: pessoa.podeEditar,
  }
}

function semAcessoOperacional(pessoa: Pessoa): Pessoa {
  return {
    ...pessoa,
    guiasLiberadas: [],
    podeDefinirProdutor: false,
    podeGerirEscala: false,
    podeTriar: false,
    gerenciaAcessos: false,
    podeCriar: false,
    podeEditar: false,
  }
}

export function pessoaEfetiva(pessoa: Pessoa, pessoas: Pessoa[]): Pessoa {
  const base = completarAcesso(pessoa)
  const status = statusDe(base)
  if (status === 'desligado' || status === 'ferias') return semAcessoOperacional({ ...base, statusAcesso: status, ativo: status !== 'desligado' })

  let efetiva = { ...base, statusAcesso: 'ativo' as const }
  for (const outra of pessoas) {
    if (statusDe(outra) !== 'ferias' || outra.delegadoParaId !== base.id) continue
    const origem = outra.acessoAntesFerias ?? snapshot(completarAcesso(outra))
    const guias = new Set<GuiaApp>(efetiva.guiasLiberadas)
    if (origem.podeDefinirProdutor || outra.papel === 'coordenador') {
      efetiva = { ...efetiva, podeDefinirProdutor: true }
      guias.add('fila')
    }
    if (origem.podeGerirEscala || outra.papel === 'coordenador' || outra.papel === 'responsavel_escala') {
      efetiva = { ...efetiva, podeGerirEscala: true }
      guias.add('escala')
    }
    efetiva = { ...efetiva, guiasLiberadas: [...guias] }
  }
  return efetiva
}

export function iniciarFerias(
  pessoas: Pessoa[],
  pessoaId: string,
  dados: { inicio: string; fim: string; delegadoParaId: string },
): Pessoa[] {
  return pessoas.map((pessoa) => {
    if (pessoa.id !== pessoaId) return pessoa
    const atual = completarAcesso(pessoa)
    return {
      ...atual,
      statusAcesso: 'ferias',
      ativo: true,
      feriasInicio: dados.inicio,
      feriasFim: dados.fim,
      delegadoParaId: dados.delegadoParaId,
      acessoAntesFerias: atual.acessoAntesFerias ?? snapshot(atual),
    }
  })
}

export function encerrarFerias(pessoas: Pessoa[], pessoaId: string): Pessoa[] {
  return pessoas.map((pessoa) => {
    if (pessoa.id !== pessoaId) return pessoa
    const antes = pessoa.acessoAntesFerias
    return {
      ...pessoa,
      statusAcesso: 'ativo',
      ativo: true,
      feriasInicio: undefined,
      feriasFim: undefined,
      delegadoParaId: undefined,
      acessoAntesFerias: undefined,
      guiasLiberadas: antes?.guiasLiberadas ?? pessoa.guiasLiberadas,
      podeDefinirProdutor: antes?.podeDefinirProdutor ?? pessoa.podeDefinirProdutor,
      podeGerirEscala: antes?.podeGerirEscala ?? pessoa.podeGerirEscala,
      podeTriar: antes?.podeTriar ?? pessoa.podeTriar,
      gerenciaAcessos: antes?.gerenciaAcessos ?? pessoa.gerenciaAcessos,
      podeCriar: antes?.podeCriar ?? pessoa.podeCriar,
      podeEditar: antes?.podeEditar ?? pessoa.podeEditar,
    }
  })
}

export function desligarPessoa(pessoas: Pessoa[], pessoaId: string): Pessoa[] {
  return pessoas.map((pessoa) => {
    if (pessoa.id !== pessoaId) return pessoa
    return {
      ...semAcessoOperacional(completarAcesso(pessoa)),
      statusAcesso: 'desligado',
      ativo: false,
      feriasInicio: undefined,
      feriasFim: undefined,
      delegadoParaId: undefined,
      acessoAntesFerias: undefined,
    }
  })
}

export function rotuloAcesso(pessoa: Pessoa, pessoas: Pessoa[]): string | null {
  const status = statusDe(pessoa)
  if (status === 'desligado') return 'Desligado'
  if (status === 'ferias') {
    const delegado = pessoas.find((p) => p.id === pessoa.delegadoParaId)
    return delegado ? `Em férias · delegado para ${delegado.nome}` : 'Em férias'
  }
  return null
}
