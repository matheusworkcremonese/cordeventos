import type { AbaLocalTecnica, Pessoa } from '../types'

export const AVISO_BH_TOTVS = 'Estimativa · ponto oficial no TOTVS'

const ORGANIZA_ESCALA_IDS = new Set(['eq-17', 'eq-06'])
const FORMATURAS_IDS = new Set(['eq-19', 'eq-07', 'eq-03'])
const GRANDES_IDS = new Set(['eq-04', 'eq-09', 'eq-17'])

function pausado(pessoa: Pessoa): boolean {
  return pessoa.statusAcesso === 'ferias' || pessoa.statusAcesso === 'desligado' || pessoa.ativo === false
}

export function organizaEscalaPadrao(pessoa: Pessoa): boolean {
  return pessoa.papel === 'coordenador'
    || pessoa.papel === 'responsavel_escala'
    || pessoa.podeGerirEscala
    || ORGANIZA_ESCALA_IDS.has(pessoa.id)
}

export function podeVerBhPadrao(pessoa: Pessoa): boolean {
  return pessoa.papel === 'coordenador' || organizaEscalaPadrao(pessoa)
}

export function designadoFormaturasPadrao(pessoa: Pessoa): boolean {
  return pessoa.papel === 'coordenador' || FORMATURAS_IDS.has(pessoa.id)
}

export function designadoGrandesPadrao(pessoa: Pessoa): boolean {
  return pessoa.papel === 'coordenador' || GRANDES_IDS.has(pessoa.id)
}

export function podeVerBh(pessoa: Pessoa): boolean {
  if (pausado(pessoa)) return false
  if (pessoa.organizaEscala) return true
  if (typeof pessoa.podeVerBh === 'boolean') return pessoa.podeVerBh
  return podeVerBhPadrao(pessoa)
}

export function rotuloCodigoEscala(codigo: string, verBh: boolean, rotulo: string): string {
  if (codigo === 'compensacao' && !verBh) return 'Compensação'
  return rotulo
}

export function podeVerLocaisTecnica(pessoa: Pessoa): boolean {
  if (pausado(pessoa)) return false
  return pessoa.papel === 'tecnico'
    || pessoa.papel === 'produtor'
    || pessoa.papel === 'coordenador'
    || pessoa.papel === 'responsavel_escala'
}

export function podeEditarAbaLocal(pessoa: Pessoa, aba: AbaLocalTecnica): boolean {
  if (!podeVerLocaisTecnica(pessoa)) return false
  if (pessoa.papel === 'tecnico' || pessoa.papel === 'coordenador' || pessoa.papel === 'responsavel_escala') return true
  return pessoa.papel === 'produtor' && aba === 'mobiliario'
}

export function podeVerFormatura(pessoa: Pessoa): boolean {
  if (pausado(pessoa)) return false
  if (pessoa.papel === 'coordenador') return true
  if (typeof pessoa.designadoFormaturas === 'boolean') return pessoa.designadoFormaturas
  return designadoFormaturasPadrao(pessoa)
}

export function podeVerGrandesEventos(pessoa: Pessoa): boolean {
  if (pausado(pessoa)) return false
  if (pessoa.papel === 'coordenador') return true
  if (typeof pessoa.designadoGrandesEventos === 'boolean') return pessoa.designadoGrandesEventos
  return designadoGrandesPadrao(pessoa)
}

const TECNICOS_SEM_NOVO_EVENTO = new Set(['eq-16', 'eq-18', 'eq-06', 'eq-15', 'eq-14', 'eq-02'])

export function podeCriarEventoDireto(pessoa: Pessoa): boolean {
  if (pausado(pessoa)) return false
  if (pessoa.papel === 'tecnico' || TECNICOS_SEM_NOVO_EVENTO.has(pessoa.id)) return false
  return pessoa.papel === 'produtor' || pessoa.papel === 'coordenador' || pessoa.gerenciaAcessos
}

export function ehGrandeEvento(evento: { grandeEvento?: boolean; nivelAtencao: string; publicoEstimado: number; ehFormatura?: boolean }): boolean {
  if (evento.ehFormatura) return false
  return Boolean(evento.grandeEvento) || evento.nivelAtencao === 'alta' || evento.publicoEstimado >= 200
}
