import type { IntakeValue, LinhaFornecedor } from '../types'

export const FORNECEDOR_VAZIO: LinhaFornecedor = {
  empresa: '',
  funcionarios: '',
  cpfCnpj: '',
  horarioChegada: '',
}

export const AJUDA_FORNECEDORES = 'Opcional. Informe empresa, funcionários que acessarão o espaço, CPF ou CNPJ e horário previsto de chegada.'

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : valor == null ? '' : String(valor)
}

export function normalizarFornecedor(valor: unknown): LinhaFornecedor {
  const item = valor && typeof valor === 'object' ? valor as Record<string, unknown> : {}
  return {
    empresa: texto(item.empresa),
    funcionarios: texto(item.funcionarios),
    cpfCnpj: texto(item.cpfCnpj || item.rg),
    horarioChegada: texto(item.horarioChegada),
  }
}

export function linhasFornecedores(value: IntakeValue | undefined): LinhaFornecedor[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => normalizarFornecedor(item))
}

export function fornecedorPreenchido(linha: LinhaFornecedor): boolean {
  return Boolean(linha.empresa.trim() || linha.funcionarios.trim() || linha.cpfCnpj.trim() || linha.horarioChegada.trim())
}

export function textoFornecedores(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  const linhas = Array.isArray(value) ? value.map((item) => normalizarFornecedor(item)).filter(fornecedorPreenchido) : []
  if (!linhas.length) return ''
  return linhas.map((linha) => [
    linha.empresa || 'Fornecedor',
    linha.funcionarios ? `equipe: ${linha.funcionarios}` : '',
    linha.cpfCnpj ? `CPF ou CNPJ: ${linha.cpfCnpj}` : '',
    linha.horarioChegada ? `chegada: ${linha.horarioChegada}` : '',
  ].filter(Boolean).join(' · ')).join('; ')
}
