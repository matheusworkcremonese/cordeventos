import type { Pessoa, Solicitacao } from '../types'

export type PapelEquipeEvento = 'produtor' | 'tecnico'

export function campusCompativel(pessoa: Pessoa, evento: Solicitacao): boolean {
  return pessoa.campus === evento.campus || pessoa.campus === 'Ambos' || evento.campus === 'Online' || evento.campus === 'Fora da sede'
}

export function ehProdutorDoEvento(pessoa: Pessoa): boolean {
  return pessoa.papel === 'produtor' || pessoa.papel === 'coordenador'
}

export function pessoasAlocadas(evento: Solicitacao, pessoas: Pessoa[], papel: PapelEquipeEvento): Pessoa[] {
  const ids = new Set(evento.equipeExecucaoIds)
  if (papel === 'tecnico' && evento.tecnicoResponsavelId) ids.add(evento.tecnicoResponsavelId)
  if (papel === 'produtor' && evento.produtorResponsavelId) ids.add(evento.produtorResponsavelId)
  return pessoas.filter((pessoa) => {
    if (!ids.has(pessoa.id)) return false
    return papel === 'tecnico' ? pessoa.papel === 'tecnico' : ehProdutorDoEvento(pessoa)
  })
}

export function aplicarAlocacaoEquipe(
  evento: Solicitacao,
  pessoa: Pessoa,
  papel: PapelEquipeEvento,
): Pick<Solicitacao, 'equipeExecucaoIds' | 'produtorResponsavelId' | 'tecnicoResponsavelId'> {
  const equipeExecucaoIds = Array.from(new Set([...evento.equipeExecucaoIds, pessoa.id]))
  if (papel === 'tecnico') {
    return {
      equipeExecucaoIds,
      produtorResponsavelId: evento.produtorResponsavelId,
      tecnicoResponsavelId: evento.tecnicoResponsavelId || pessoa.id,
    }
  }
  return {
    equipeExecucaoIds,
    produtorResponsavelId: evento.produtorResponsavelId || pessoa.id,
    tecnicoResponsavelId: evento.tecnicoResponsavelId,
  }
}

export function aplicarRemocaoEquipe(
  evento: Solicitacao,
  pessoaId: string,
  papel: PapelEquipeEvento,
  pessoas: Pessoa[],
): Pick<Solicitacao, 'equipeExecucaoIds' | 'produtorResponsavelId' | 'tecnicoResponsavelId'> {
  const equipeExecucaoIds = evento.equipeExecucaoIds.filter((id) => id !== pessoaId)
  if (papel === 'tecnico') {
    const restantes = equipeExecucaoIds.filter((id) => pessoas.find((pessoa) => pessoa.id === id)?.papel === 'tecnico')
    return {
      equipeExecucaoIds,
      produtorResponsavelId: evento.produtorResponsavelId,
      tecnicoResponsavelId: evento.tecnicoResponsavelId === pessoaId ? restantes[0] : evento.tecnicoResponsavelId,
    }
  }
  const restantes = equipeExecucaoIds.filter((id) => {
    const pessoa = pessoas.find((item) => item.id === id)
    return pessoa ? ehProdutorDoEvento(pessoa) : false
  })
  return {
    equipeExecucaoIds,
    produtorResponsavelId: evento.produtorResponsavelId === pessoaId ? restantes[0] : evento.produtorResponsavelId,
    tecnicoResponsavelId: evento.tecnicoResponsavelId,
  }
}
