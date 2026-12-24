import catalogsJson from './catalogs.json'
import { completarAcesso } from '../lib/acesso'
import { horarioPadraoBase } from '../lib/jornada'
import type { Curso, Feriado, GuiaApp, HorarioPadrao, Local, Pessoa, TipoEvento } from '../types'

type PessoaCatalogo = Omit<Pessoa, 'horarioPadrao' | 'guiasLiberadas' | 'gerenciaAcessos' | 'podeTriar'> & {
  horarioPadrao?: HorarioPadrao
  guiasLiberadas?: GuiaApp[]
  gerenciaAcessos?: boolean
  podeTriar?: boolean
}

export const catalogs = {
  ...(catalogsJson as {
    tipos: TipoEvento[]
    formatos: string[]
    campi: string[]
    locais: Local[]
    cursos: Curso[]
    unidades: string[]
    acompanhamento: string[]
    feriados: Feriado[]
    equipe: PessoaCatalogo[]
    produtoras: string[]
    tecnicos: string[]
  }),
  equipe: (catalogsJson as { equipe: PessoaCatalogo[] }).equipe.map((p) => completarAcesso({
    ...p,
    horarioPadrao: p.horarioPadrao ?? horarioPadraoBase(
      p.perfilPlanner === 'Estagiária' || p.apelido === 'Julia' || p.apelido === 'Estagiária POA' ? '6h' : '8h',
    ),
  })),
}

export const tiposEvento = catalogs.tipos
export const locais = catalogs.locais
export const cursos = catalogs.cursos
export const feriados = catalogs.feriados
export const equipeCatalogo = catalogs.equipe
export const unidades = catalogs.unidades
export const formatos = catalogs.formatos
export const campi = catalogs.campi
export const acompanhamento = catalogs.acompanhamento

export function tipoPorNome(nome: string): TipoEvento | undefined {
  return tiposEvento.find((t) => t.nome === nome)
}

export function localPorId(id: string): Local | undefined {
  return locais.find((l) => l.id === id)
}

export function localPorNome(nome: string): Local | undefined {
  return locais.find((l) => l.nome === nome)
}

export { feriadoEm, feriadoNoCampus } from '../lib/feriados'
