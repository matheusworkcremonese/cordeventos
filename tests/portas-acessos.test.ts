import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { guiasDaPessoa, podeAcessarRota } from '../src/lib/acesso'
import { desligarPessoa, iniciarFerias, encerrarFerias, pessoaEfetiva, rotaPermitidaNaPorta } from '../src/lib/acessosEquipe'
import { agendaParaSetores, eventoParaSetores, filtrarAgendaSetores, textoPublicoSeguro } from '../src/lib/agendaSetores'
import { montarSolicitacaoExterna, validarPedidoExterno } from '../src/lib/solicitacaoExterna'
import { podeDefinirProdutor, podeGerirEscala } from '../src/lib/permissions'

describe('porta do solicitante externo', () => {
  it('monta um pedido externo para a fila, sem abrir o sistema interno', () => {
    const pedido = {
      empresa: 'Instituto Exemplo',
      responsavel: 'Lia Costa',
      telefone: '51999990000',
      email: 'lia@exemplo.org',
      campus: 'POA' as const,
      espaco: 'Teatro Unisinos',
      data: '2027-09-10',
      horaInicio: '19:00',
      horaFim: '22:00',
      publico: 300,
      formato: 'Presencial' as const,
      montagem: true,
      montagemDetalhe: 'Som e luz',
      fornecedores: 'Luz & Cia',
      coffee: true,
      observacoes: 'Chegada às 16h',
    }
    expect(validarPedidoExterno(pedido)).toBeNull()
    const sol = montarSolicitacaoExterna(pedido, 'CE-2027-0099')
    expect(sol.origem).toBe('externo')
    expect(sol.status).toBe('solicitado')
    expect(sol.tipo).toBe('Locação')
    expect(sol.campus).toBe('POA')
    expect(sol.solicitanteId.startsWith('externo-')).toBe(true)
    const state = criarEstadoDemo()
    const solicitante = state.pessoas.find((p) => p.id === 'eq-sol')!
    expect(podeAcessarRota(solicitante, '/fila')).toBe(false)
    expect(podeAcessarRota(solicitante, '/agenda')).toBe(false)
    expect(podeAcessarRota(solicitante, '/externo')).toBe(true)
    expect(podeAcessarRota(solicitante, '/solicitar')).toBe(true)
    expect(podeAcessarRota(solicitante, '/meus-pedidos')).toBe(true)
    expect(podeAcessarRota(solicitante, '/cadastros')).toBe(false)
    expect(rotaPermitidaNaPorta('externo', '/externo')).toBe(true)
    expect(rotaPermitidaNaPorta('externo', '/fila')).toBe(false)
    expect(rotaPermitidaNaPorta('externo', '/solicitar')).toBe(false)
    expect(rotaPermitidaNaPorta('externo', '/agenda')).toBe(false)
    expect(rotaPermitidaNaPorta('externo', '/cadastros')).toBe(false)
  })
})

describe('agenda somente visualização para setores', () => {
  it('mostra só status públicos e esconde dados internos', () => {
    const state = criarEstadoDemo()
    const confirmado = state.solicitacoes.find((s) => s.id === 'sol-12')!
    const publico = eventoParaSetores(confirmado)!
    expect(publico.status).toBe('Confirmado')
    expect(publico.titulo).toBe('Mesa-redonda de Pesquisa')
    expect(publico.limpeza).toBe(true)
    const texto = textoPublicoSeguro(publico)
    expect(texto).not.toMatch(/CC-|centro de custo|banco de horas|Kelly|Jonas/i)
    expect(JSON.stringify(publico)).not.toContain(confirmado.centroCusto ?? '___')
    expect(JSON.stringify(publico)).not.toContain('limpezaObs')
    expect(JSON.stringify(publico)).not.toContain('Limpeza após coffee')
    expect(JSON.stringify(publico)).not.toContain('Kelly')
    expect(Object.keys(publico).sort()).toEqual([
      'abertura', 'campus', 'coffee', 'data', 'formato', 'horarioEvento', 'id',
      'limpeza', 'local', 'mobiliario', 'montagem', 'publicoPrevisto', 'status', 'titulo',
    ])
    expect(rotaPermitidaNaPorta('setor', '/agenda-setores')).toBe(true)
    expect(rotaPermitidaNaPorta('setor', '/agenda')).toBe(false)
    expect(rotaPermitidaNaPorta('setor', '/escala')).toBe(false)
    expect(rotaPermitidaNaPorta('setor', '/fila')).toBe(false)
    expect(rotaPermitidaNaPorta('setor', '/cadastros')).toBe(false)
    expect(eventoParaSetores(state.solicitacoes.find((s) => s.status === 'solicitado')!)).toBeNull()
    const agenda = agendaParaSetores(state.solicitacoes)
    expect(agenda.every((item) => ['Confirmado', 'Cancelado', 'Adiado'].includes(item.status))).toBe(true)
    expect(filtrarAgendaSetores(agenda, { campus: 'SL', busca: 'mesa-redonda' }).some((item) => item.id === 'sol-12')).toBe(true)
    expect(filtrarAgendaSetores(agenda, { campus: 'POA', busca: 'mesa-redonda' })).toHaveLength(0)
  })
})

describe('férias e desligamento', () => {
  it('pausa o acesso, delega permissões críticas e restaura depois', () => {
    const state = criarEstadoDemo()
    const adriano = state.pessoas.find((p) => p.id === 'eq-adriano')!
    const kelly = state.pessoas.find((p) => p.apelido === 'Kelly')!
    expect(podeDefinirProdutor(kelly)).toBe(false)
    const emFerias = iniciarFerias(state.pessoas, adriano.id, { inicio: '2027-01-10', fim: '2027-01-24', delegadoParaId: kelly.id })
    const adrianoFerias = pessoaEfetiva(emFerias.find((p) => p.id === adriano.id)!, emFerias)
    const kellyDelegada = pessoaEfetiva(emFerias.find((p) => p.id === kelly.id)!, emFerias)
    expect(adrianoFerias.statusAcesso).toBe('ferias')
    expect(guiasDaPessoa(adrianoFerias)).toEqual([])
    expect(podeDefinirProdutor(adrianoFerias)).toBe(false)
    expect(podeDefinirProdutor(kellyDelegada)).toBe(true)
    expect(podeGerirEscala(kellyDelegada)).toBe(true)
    expect(kellyDelegada.guiasLiberadas).toEqual(expect.arrayContaining(['fila', 'escala']))
    const restaurado = encerrarFerias(emFerias, adriano.id)
    const adrianoVolta = pessoaEfetiva(restaurado.find((p) => p.id === adriano.id)!, restaurado)
    const kellyVolta = pessoaEfetiva(restaurado.find((p) => p.id === kelly.id)!, restaurado)
    expect(adrianoVolta.statusAcesso).toBe('ativo')
    expect(guiasDaPessoa(adrianoVolta).length).toBeGreaterThan(0)
    expect(podeDefinirProdutor(kellyVolta)).toBe(false)
  })

  it('desliga o acesso e preserva o histórico dos eventos', () => {
    const state = criarEstadoDemo()
    const jonas = state.pessoas.find((p) => p.apelido === 'Jonas')!
    const antes = state.solicitacoes.filter((s) => s.reservaTramitacaoId === jonas.id || s.produtorResponsavelId === jonas.id)
    expect(antes.length).toBeGreaterThan(0)
    const depois = desligarPessoa(state.pessoas, jonas.id)
    const jonasDesligado = pessoaEfetiva(depois.find((p) => p.id === jonas.id)!, depois)
    expect(jonasDesligado.statusAcesso).toBe('desligado')
    expect(jonasDesligado.ativo).toBe(false)
    expect(guiasDaPessoa(jonasDesligado)).toEqual([])
    expect(podeAcessarRota(jonasDesligado, '/fila')).toBe(false)
    expect(state.solicitacoes.filter((s) => s.reservaTramitacaoId === jonas.id || s.produtorResponsavelId === jonas.id)).toHaveLength(antes.length)
    expect(state.pessoas.find((p) => p.id === jonas.id)?.nome).toBe(jonas.nome)
  })
})
