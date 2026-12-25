import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { AJUDA_PUBLICO_EXTERNO, INTAKE_FIELDS, camposVisiveis } from '../src/config/intakeSchema'
import { datasAdicionaisDoTexto, precisaAlertaAntecedencia } from '../src/lib/antecedencia'
import { eventoNoCampus } from '../src/lib/campusPreferencia'
import { AJUDA_FORNECEDORES, linhasFornecedores, textoFornecedores } from '../src/lib/fornecedores'
import { montarSolicitacao, validarEtapa } from '../src/lib/intakeFlow'
import { capacidadeDoPedido, mensagemLotacao, quantidadeOpcional, totalPrevistoParticipantes, ultrapassaCapacidade } from '../src/lib/publicoEvento'
import { montarSolicitacaoExterna, validarPedidoExterno, type PedidoExterno } from '../src/lib/solicitacaoExterna'
import { montarEmailGestaoAcademica } from '../src/lib/emailGestaoAcademica'
import { alertasDaLista } from '../src/services/alerts'

const FONTES = [
  'src/config/intakeSchema.ts',
  'src/pages/SolicitarPage.tsx',
  'src/pages/ExternoPage.tsx',
  'src/pages/NovoEventoPage.tsx',
  'src/components/IntakeField.tsx',
  'src/lib/emailGestaoAcademica.ts',
  'src/lib/solicitacaoExterna.ts',
]

function ler(caminho: string) {
  return readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8')
}

describe('antecedência mínima de 10 dias', () => {
  it('alerta quando faltam menos de 10 dias e libera a partir de 10', () => {
    expect(precisaAlertaAntecedencia('2026-12-30', '2026-12-25')).toBe(true)
    expect(precisaAlertaAntecedencia('2027-01-03', '2026-12-25')).toBe(true)
    expect(precisaAlertaAntecedencia('2027-01-04', '2026-12-25')).toBe(false)
    expect(precisaAlertaAntecedencia('2027-01-10', '2026-12-25')).toBe(false)
  })

  it('não bloqueia o avanço da etapa 3 quando a data está próxima', () => {
    const falha = validarEtapa(3, {
      nomeEvento: 'Encontro curto',
      data: '2026-12-28',
      horaInicio: '09:00',
      horaFim: '11:00',
      aberturaSala: '08:30',
      precisaMontagem: 'Não',
      descricao: 'Pedido excepcional',
      participantesInternos: 20,
      participantesExternos: '',
      eventoInscricoes: 'Não',
      controleAcesso: 'Lista de Presença',
      coffee: 'Não',
      promocao: 'Unisinos Organizadora',
      criarSite: 'Não',
    })
    expect(falha).toBeNull()
  })

  it('lê datas adicionais no formato do formulário', () => {
    expect(datasAdicionaisDoTexto('28/12/26 - 09:00 / 11:00')).toEqual(['2026-12-28'])
  })
})

describe('capacidade do espaço e público', () => {
  it('compara o total previsto com a capacidade do local', () => {
    const capacidade = capacidadeDoPedido({ campus: 'São Leopoldo', localOficial: 'auditorio-biblioteca', formato: 'Presencial' })
    expect(capacidade).toBe(120)
    expect(ultrapassaCapacidade(80, capacidade)).toBe(false)
    expect(ultrapassaCapacidade(8000, capacidade)).toBe(true)
    expect(mensagemLotacao(8000, capacidade)).toContain('8000')
    expect(mensagemLotacao(8000, capacidade)).toContain('120')
    expect(mensagemLotacao(80, capacidade)).toBeNull()
  })

  it('participantes externos em branco viram 0 e entram no total', () => {
    expect(quantidadeOpcional('')).toBe(0)
    expect(quantidadeOpcional(undefined)).toBe(0)
    expect(totalPrevistoParticipantes(40, '')).toBe(40)
    const state = criarEstadoDemo()
    const sessao = state.pessoas.find((p) => p.id === 'eq-sol')!
    const sol = montarSolicitacao({
      campus: 'São Leopoldo',
      localOficial: 'auditorio-biblioteca',
      tipoFormulario: 'Evento',
      formato: 'Presencial',
      participantesInternos: 40,
      participantesExternos: '',
      nomeEvento: 'Aula aberta',
      data: '2027-09-01',
    }, sessao, 'CE-2027-0888')
    expect(sol.participantesExternos).toBe(0)
    expect(sol.publicoEstimado).toBe(40)
  })
})

describe('LGPD e fornecedores', () => {
  it('não pede CPF de participantes em formulários, e-mail ou textos de ajuda', () => {
    const juntos = FONTES.map(ler).join('\n')
    expect(juntos).not.toContain('lista com nome e CPF')
    expect(juntos).not.toContain('CPF dos participantes')
    expect(juntos).not.toContain('AVISO_LISTA_CPF')
    expect(AJUDA_PUBLICO_EXTERNO).toContain('será considerado 0')
    expect(INTAKE_FIELDS.find((field) => field.id === 'participantesInternos')?.required).toBe(true)
    expect(INTAKE_FIELDS.find((field) => field.id === 'participantesExternos')?.required).toBeFalsy()
  })

  it('fornecedor usa CPF ou CNPJ e não pede RG nem veículo', () => {
    const juntos = FONTES.map(ler).join('\n')
    expect(juntos).not.toContain('Modelo / placa')
    expect(juntos).not.toContain('modelo/placa')
    expect(juntos).not.toMatch(/placeholder="RG"/)
    expect(AJUDA_FORNECEDORES).toContain('CPF ou CNPJ')
    const linhas = linhasFornecedores([{ empresa: 'Som Luz', funcionarios: 'Ana', rg: '123', modeloPlaca: 'ABC1D23', horarioChegada: '08:00' }])
    expect(linhas[0]).toEqual({ empresa: 'Som Luz', funcionarios: 'Ana', cpfCnpj: '123', horarioChegada: '08:00' })
    expect(textoFornecedores(linhas)).toContain('CPF ou CNPJ: 123')
    expect(textoFornecedores(linhas)).not.toContain('ABC1D23')
    const evento = criarEstadoDemo().solicitacoes.find((item) => item.id === 'sol-16')!
    const email = montarEmailGestaoAcademica({
      ...evento,
      participantesInternos: 30,
      participantesExternos: 0,
      fornecedores: linhas,
    })
    expect(email.corpo).toContain('Participantes externos: 0')
    expect(email.corpo).toContain('CPF ou CNPJ: 123')
    expect(email.corpo).not.toContain('CPF dos participantes')
  })
})

describe('centro de custo em um só lugar e alertas por campus', () => {
  it('não repete Centro de Custo no fim do formulário', () => {
    const finais = camposVisiveis({ unidadeResponsavel: 'UNITEC - Unidade de Inovação e Tecnologia', promocao: 'Unisinos Organizadora', tipoAprovacao: 'solicitante' }, 5).map((field) => field.id)
    expect(finais).not.toContain('centroCusto')
    expect(finais).not.toContain('aprovadorCustoNome')
    const academica = camposVisiveis({ unidadeResponsavel: 'DGRAD - Diretoria Acadêmica de Graduação', promocao: 'Unisinos Organizadora' }, 2).map((field) => field.id)
    expect(academica).toContain('avisoGestao')
    expect(academica).not.toContain('centroCustosNumeroDescritivo')
  })

  it('mantém alertas de POA e SL e respeita o filtro de campus', () => {
    const state = criarEstadoDemo()
    const sl = state.solicitacoes.filter((evento) => eventoNoCampus(evento, 'SL'))
    const poa = state.solicitacoes.filter((evento) => eventoNoCampus(evento, 'POA'))
    const alertasSl = alertasDaLista(sl, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala })
    const alertasPoa = alertasDaLista(poa, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala })
    const alertasTodos = alertasDaLista(state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala })
    expect(alertasSl.length).toBeGreaterThan(3)
    expect(alertasPoa.length).toBeGreaterThan(3)
    expect(alertasSl.every((alerta) => sl.some((evento) => evento.id === alerta.eventoId))).toBe(true)
    expect(alertasPoa.every((alerta) => poa.some((evento) => evento.id === alerta.eventoId))).toBe(true)
    expect(alertasTodos.length).toBeGreaterThanOrEqual(alertasSl.length + alertasPoa.length)
  })

  it('pedido externo trata público interno vazio como 0', () => {
    const pedido: PedidoExterno = {
      empresa: 'Instituto Exemplo',
      responsavel: 'Lia Costa',
      telefone: '51999990000',
      email: 'lia@exemplo.org',
      campus: 'POA',
      espaco: 'Teatro Unisinos',
      data: '2027-09-10',
      horaInicio: '19:00',
      horaFim: '22:00',
      publico: 300,
      publicoInterno: '',
      formato: 'Presencial',
      montagem: false,
      montagemDetalhe: '',
      fornecedores: '',
      fornecedorEmpresa: 'Luz & Cia',
      fornecedorCpfCnpj: '12.345.678/0001-90',
      coffee: false,
      observacoes: '',
    }
    expect(validarPedidoExterno(pedido)).toBeNull()
    const sol = montarSolicitacaoExterna(pedido, 'CE-2027-0098')
    expect(sol.participantesInternos).toBe(0)
    expect(sol.participantesExternos).toBe(300)
    expect(sol.publicoEstimado).toBe(300)
    expect(sol.fornecedores?.[0]?.cpfCnpj).toBe('12.345.678/0001-90')
  })
})
