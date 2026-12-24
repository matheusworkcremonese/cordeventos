import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { guiasDaPessoa, navDaPessoa, podeAcessarRota } from '../src/lib/acesso'
import { montarInformativo, MODELOS_PADRAO } from '../src/lib/informativos'
import { alertasDoEvento, camposRelatorioFaltando, possiveisDuplicatas } from '../src/services/alerts'

describe('controle de acesso por guia', () => {
  it('solicitante da Intranet vê só Solicitar e o acompanhamento dos próprios pedidos', () => {
    const state = criarEstadoDemo()
    const solicitante = state.pessoas.find((p) => p.papel === 'solicitante')!
    expect(guiasDaPessoa(solicitante)).toEqual(['solicitar'])
    expect(navDaPessoa(solicitante).map((n) => n.to)).toEqual(['/solicitar', '/meus-pedidos'])
    expect(podeAcessarRota(solicitante, '/solicitar')).toBe(true)
    expect(podeAcessarRota(solicitante, '/meus-pedidos')).toBe(true)
    expect(podeAcessarRota(solicitante, '/fila')).toBe(false)
    expect(podeAcessarRota(solicitante, '/agenda')).toBe(false)
    expect(podeAcessarRota(solicitante, '/escala')).toBe(false)
    expect(podeAcessarRota(solicitante, '/relatorios')).toBe(false)
    expect(podeAcessarRota(solicitante, '/cadastros')).toBe(false)
  })

  it('coordenador acessa as guias internas, inclusive Cadastros', () => {
    const state = criarEstadoDemo()
    const coord = state.pessoas.find((p) => p.papel === 'coordenador')!
    expect(guiasDaPessoa(coord)).toEqual(['solicitar', 'fila', 'agenda', 'escala', 'locais', 'formaturas', 'grandes', 'relatorios', 'cadastros'])
    expect(podeAcessarRota(coord, '/cadastros')).toBe(true)
    expect(coord.gerenciaAcessos).toBe(true)
  })
})

describe('alertas operacionais e de relatório', () => {
  it('detecta possível duplicidade por título parecido na mesma data', () => {
    const state = criarEstadoDemo()
    const original = state.solicitacoes.find((s) => s.id === 'sol-12')!
    const dups = possiveisDuplicatas(original, state.solicitacoes)
    expect(dups.some((d) => d.id === 'sol-16')).toBe(true)
  })

  it('lista campos faltantes para relatórios mensais e anuais', () => {
    const state = criarEstadoDemo()
    const incompleto = state.solicitacoes.find((s) => s.id === 'sol-17')!
    const faltando = camposRelatorioFaltando(incompleto)
    expect(faltando).toEqual(expect.arrayContaining(['Centro de Custo', 'Aprovador do custo', 'Público estimado', 'Curso/área', 'Unidade', 'Local confirmado', 'Produtor responsável']))
  })

  it('alerta limpeza e mobiliário pendentes', () => {
    const state = criarEstadoDemo()
    const limpeza = state.solicitacoes.find((s) => s.id === 'sol-12')!
    const mobiliario = state.solicitacoes.find((s) => s.id === 'sol-11')!
    const alertasLimpeza = alertasDoEvento(limpeza, state.solicitacoes, 15, 15)
    const alertasMob = alertasDoEvento(mobiliario, state.solicitacoes, 15, 15)
    expect(alertasLimpeza.some((a) => a.tipo === 'limpeza')).toBe(true)
    expect(alertasMob.some((a) => a.tipo === 'mobiliario')).toBe(true)
  })
})

describe('modelos de informativo', () => {
  it('preenche as variáveis com os dados do evento', () => {
    const state = criarEstadoDemo()
    const evento = state.solicitacoes.find((s) => s.id === 'sol-12')!
    const modelo = MODELOS_PADRAO.find((m) => m.id === 'mod-confirmacao')!
    const texto = montarInformativo(modelo, evento, state.pessoas)
    expect(texto.assunto).toContain('Mesa-redonda de Pesquisa')
    expect(texto.assunto).toContain('18/08/2027')
    expect(texto.corpo).toContain(evento.solicitanteNome)
    expect(texto.corpo).toContain('Sala CONSUN')
    expect(texto.corpo).toContain('14:00 às 17:00')
    expect(texto.corpo).not.toContain('{{titulo}}')
  })
})
