import type { Campus, Formato, Solicitacao } from '../types'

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
  publico: number
  formato: Formato
  montagem: boolean
  montagemDetalhe: string
  fornecedores: string
  coffee: boolean
  observacoes: string
}

export function validarPedidoExterno(pedido: PedidoExterno): string | null {
  if (!pedido.empresa.trim()) return 'Informe a empresa ou instituição.'
  if (!pedido.responsavel.trim()) return 'Informe o responsável.'
  if (!pedido.telefone.trim()) return 'Informe o telefone.'
  if (!pedido.email.includes('@')) return 'Informe um e-mail válido.'
  if (pedido.campus !== 'SL' && pedido.campus !== 'POA') return 'Escolha o campus.'
  if (!pedido.espaco.trim()) return 'Informe o espaço pretendido.'
  if (!pedido.data || !pedido.horaInicio || !pedido.horaFim) return 'Informe data e horários.'
  if (!pedido.publico || pedido.publico < 1) return 'Informe a estimativa de público.'
  return null
}

export function montarSolicitacaoExterna(pedido: PedidoExterno, protocolo: string): Solicitacao {
  const agora = new Date().toISOString()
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
    localId: 'loc-001',
    localNome: pedido.espaco.trim(),
    publicoEstimado: pedido.publico,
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
    respostas: {
      empresa: pedido.empresa,
      telefone: pedido.telefone,
      montagemDetalhe: pedido.montagemDetalhe,
      fornecedoresTexto: pedido.fornecedores,
      coffee: pedido.coffee ? 'Sim' : 'Não',
      observacoes: pedido.observacoes,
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
