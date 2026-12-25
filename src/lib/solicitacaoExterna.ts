import { localPorNome } from '../data/catalogs'
import { textoFornecedores } from './fornecedores'
import { quantidadeOpcional, totalPrevistoParticipantes } from './publicoEvento'
import type { Campus, Formato, LinhaFornecedor, Solicitacao } from '../types'

export interface PedidoExterno {
  empresa: string
  responsavel: string
  telefone: string
  email: string
  campus: 'SL' | 'POA'
  espaco: string
  data: string
  horaInicio: string
  horaFim: string
  publico: number | ''
  publicoInterno?: number | ''
  formato: Formato
  montagem: boolean
  montagemDetalhe: string
  fornecedores: string
  fornecedorEmpresa?: string
  fornecedorFuncionarios?: string
  fornecedorCpfCnpj?: string
  fornecedorHorario?: string
  coffee: boolean
  observacoes: string
}

export function publicoExternoDoPedido(pedido: PedidoExterno): number {
  return quantidadeOpcional(pedido.publico)
}

export function totalPublicoExterno(pedido: PedidoExterno): number {
  return totalPrevistoParticipantes(pedido.publicoInterno, pedido.publico)
}

export function fornecedorDoPedido(pedido: PedidoExterno): LinhaFornecedor | null {
  const linha: LinhaFornecedor = {
    empresa: pedido.fornecedorEmpresa?.trim() || '',
    funcionarios: pedido.fornecedorFuncionarios?.trim() || '',
    cpfCnpj: pedido.fornecedorCpfCnpj?.trim() || '',
    horarioChegada: pedido.fornecedorHorario?.trim() || '',
  }
  if (!linha.empresa && !linha.funcionarios && !linha.cpfCnpj && !linha.horarioChegada) return null
  return linha
}

export function validarPedidoExterno(pedido: PedidoExterno): string | null {
  if (!pedido.empresa.trim()) return 'Informe a empresa ou instituição.'
  if (!pedido.responsavel.trim()) return 'Informe o responsável.'
  if (!pedido.telefone.trim()) return 'Informe o telefone.'
  if (!pedido.email.includes('@')) return 'Informe um e-mail válido.'
  if (pedido.campus !== 'SL' && pedido.campus !== 'POA') return 'Escolha o campus.'
  if (!pedido.espaco.trim()) return 'Informe o espaço pretendido.'
  if (!pedido.data || !pedido.horaInicio || !pedido.horaFim) return 'Informe data e horários.'
  if (!publicoExternoDoPedido(pedido) || publicoExternoDoPedido(pedido) < 1) return 'Informe o público externo.'
  return null
}

export function montarSolicitacaoExterna(pedido: PedidoExterno, protocolo: string): Solicitacao {
  const agora = new Date().toISOString()
  const local = localPorNome(pedido.espaco.trim())
  const internos = quantidadeOpcional(pedido.publicoInterno)
  const externos = publicoExternoDoPedido(pedido)
  const fornecedor = fornecedorDoPedido(pedido)
  const fornecedoresTexto = textoFornecedores(fornecedor ? [fornecedor] : pedido.fornecedores)
  return {
    id: crypto.randomUUID(),
    protocolo,
    status: 'solicitado',
    tipo: 'Locação',
    nomeEvento: `${pedido.empresa.trim()} · ${pedido.espaco.trim()}`,
    campus: pedido.campus as Campus,
    data: pedido.data,
    horaInicio: pedido.horaInicio,
    horaFim: pedido.horaFim,
    montagemInicio: pedido.montagem ? pedido.horaInicio : undefined,
    localId: local?.id ?? 'loc-001',
    localNome: pedido.espaco.trim(),
    publicoEstimado: totalPublicoExterno(pedido),
    participantesInternos: internos,
    participantesExternos: externos,
    formato: pedido.formato,
    solicitanteId: `externo-${pedido.email.trim().toLowerCase()}`,
    solicitanteNome: pedido.responsavel.trim(),
    solicitanteEmail: pedido.email.trim().toLowerCase(),
    unidade: 'LOCAÇÃO',
    cursoArea: pedido.empresa.trim(),
    nivelAtencao: 'moderada',
    janelaAntes: 5,
    janelaDepois: 0,
    equipeExecucaoIds: [],
    precisaLimpeza: pedido.coffee,
    limpezaSolicitada: false,
    precisaMobiliario: pedido.montagem,
    mobiliarioSolicitado: false,
    origem: 'externo',
    fornecedores: fornecedor ? [fornecedor] : undefined,
    respostas: {
      empresa: pedido.empresa,
      telefone: pedido.telefone,
      montagemDetalhe: pedido.montagemDetalhe,
      fornecedoresTexto,
      coffee: pedido.coffee ? 'Sim' : 'Não',
      observacoes: pedido.observacoes,
      participantesInternos: internos,
      participantesExternos: externos,
    },
    criadoEm: agora,
    atualizadoEm: agora,
    historico: [{
      id: crypto.randomUUID(),
      quando: agora,
      quemId: 'externo',
      quemNome: pedido.responsavel.trim(),
      acao: 'Solicitado',
      detalhe: 'Pedido externo recebido para triagem',
    }],
  }
}
