import type { FormandoFormatura, OrdenacaoFormandos } from '../types'

function compararTexto(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
}

export function completarFormando(formando: Partial<FormandoFormatura> & Pick<FormandoFormatura, 'id' | 'nome' | 'status'>): FormandoFormatura {
  return {
    id: formando.id,
    nome: formando.nome,
    turma: formando.turma ?? '',
    musica: formando.musica ?? '',
    status: formando.status,
  }
}

export function ordenarFormandos(formandos: FormandoFormatura[], modo: OrdenacaoFormandos): FormandoFormatura[] {
  const lista = formandos.map((item, indice) => ({ ...completarFormando(item), indice }))
  const ordenada = modo === 'nome'
    ? lista.slice().sort((a, b) => compararTexto(a.nome, b.nome) || compararTexto(a.turma, b.turma) || a.indice - b.indice)
    : modo === 'turma'
      ? lista.slice().sort((a, b) => compararTexto(a.turma, b.turma) || a.indice - b.indice)
      : lista.slice().sort((a, b) => compararTexto(a.turma, b.turma) || compararTexto(a.nome, b.nome) || a.indice - b.indice)
  return ordenada.map(({ indice: _indice, ...item }) => item)
}

export const ROTULO_ORDENACAO_FORMANDOS: Record<OrdenacaoFormandos, string> = {
  nome: 'Por Nome (A–Z)',
  turma: 'Por Turma',
  turma_nome: 'Por Turma + Nome',
}
