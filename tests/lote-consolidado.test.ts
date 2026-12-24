import { describe, expect, it } from 'vitest'
import { catalogs } from '../src/data/catalogs'
import { locaisParaEquipe } from '../src/data/locaisInfo'
import { criarEstadoDemo } from '../src/data/demoSeed'
import {
  LINK_POSTOS_AULA,
  PROMOCAO_APOIADORA,
  PROMOCAO_COORGANIZADORA,
  PROMOCAO_DESCRITIVOS,
  PROMOCAO_ORGANIZADORA,
  PROMOCOES,
  camposVisiveis,
} from '../src/config/intakeSchema'
import { campusPadraoDaPessoa } from '../src/lib/campusPreferencia'
import { exigeCcDiretoNasRespostas, unidadeAcademica, unidadeExigeCcDireto } from '../src/lib/centroCustoUnidade'
import {
  alertaSeisDiasSeguidos,
  completarRegraClt,
  minimoDomingosPadrao,
  resumoDomingosMes,
  textoAbonoFolgaObrigatoria,
} from '../src/lib/cltEscala'
import { EMAIL_GACAD, montarEmailGestaoAcademica } from '../src/lib/emailGestaoAcademica'
import { jornadaPelosEventos } from '../src/lib/escalaHorario'
import {
  eventoExcedeJornada,
  orientacaoCoberturaIntervalo,
  sugerirSegundoColaborador,
} from '../src/lib/escalaCobertura'
import { montarSolicitacao } from '../src/lib/intakeFlow'
import { calcularSaldoDia, formatMinutos, horarioPadraoBase } from '../src/lib/jornada'
import { eventoSegueGestaoAcademica } from '../src/lib/workflow'
import type { EscalaDia, Pessoa, Solicitacao } from '../src/types'

function pessoaDemo(id: string): Pessoa {
  return criarEstadoDemo().pessoas.find((p) => p.id === id)!
}

function diaTrabalho(pessoa: Pessoa, data: string): EscalaDia {
  return {
    id: `${pessoa.id}-${data}`,
    pessoaId: pessoa.id,
    data,
    tipo: 'turno',
    status: 'trabalho',
    codigo: 'trabalho',
    entrada1: '08:00',
    saida1: '12:00',
    entrada2: '13:00',
    saida2: '17:00',
    turnoInicio: '08:00',
    turnoFim: '17:00',
  }
}

describe('folga obrigatória e e-mail de abono', () => {
  it('não abate o banco de horas e monta o texto para o Adriano', () => {
    const pessoa = pessoaDemo('eq-16')
    const escala: EscalaDia[] = [{
      id: 'fo-1',
      pessoaId: pessoa.id,
      data: '2027-08-18',
      tipo: 'folga_obrigatoria',
      status: 'folga',
      codigo: 'folga_obrigatoria',
    }]
    const saldo = calcularSaldoDia(pessoa, '2027-08-18', escala)
    expect(saldo.saldoMin).toBe(0)
    expect(formatMinutos(saldo.saldoMin)).toBe('00h00')

    const email = textoAbonoFolgaObrigatoria(pessoa, '2027-08-18')
    expect(email.assunto).toContain('Abono de folga obrigatória')
    expect(email.assunto).toContain('Matheus')
    expect(email.corpo).toContain('18/08/2027')
    expect(email.corpo).toContain('não abate o banco de horas')
    expect(email.mailto.startsWith('mailto:adriano.eventos@unisinos.br')).toBe(true)
  })
})

describe('CLT: 6 dias seguidos e domingos de folga', () => {
  it('alerta 6 dias trabalhados em sequência', () => {
    const pessoa = pessoaDemo('eq-16')
    const dias = ['2027-08-16', '2027-08-17', '2027-08-18', '2027-08-19', '2027-08-20', '2027-08-21', '2027-08-22']
    const escala = dias.slice(0, 6).map((data) => diaTrabalho(pessoa, data))
    expect(alertaSeisDiasSeguidos(pessoa, dias, escala)).toBe(true)
    expect(alertaSeisDiasSeguidos(pessoa, dias, escala.slice(0, 5))).toBe(false)
  })

  it('usa 1 domingo/mês para homens e 2 para mulheres, inclusive na equipe real', () => {
    const state = criarEstadoDemo()
    const matheus = completarRegraClt(state.pessoas.find((p) => p.id === 'eq-16')!)
    const catia = completarRegraClt(state.pessoas.find((p) => p.id === 'eq-catia')!)
    const claiton = completarRegraClt(state.pessoas.find((p) => p.id === 'eq-06')!)
    const kelly = completarRegraClt(state.pessoas.find((p) => p.id === 'eq-11')!)
    expect(matheus.sexo).toBe('M')
    expect(matheus.minDomingosFolgaMes).toBe(1)
    expect(claiton.minDomingosFolgaMes).toBe(1)
    expect(catia.sexo).toBe('F')
    expect(catia.minDomingosFolgaMes).toBe(2)
    expect(kelly.minDomingosFolgaMes).toBe(2)
    expect(minimoDomingosPadrao('M')).toBe(1)
    expect(minimoDomingosPadrao('F')).toBe(2)

    const agosto = ['2027-08-01', '2027-08-08', '2027-08-15', '2027-08-22', '2027-08-29']
    const trabalhouTodos = agosto.map((data) => diaTrabalho(catia, data))
    const resumoMulher = resumoDomingosMes(catia, '2027-08-18', trabalhouTodos)
    expect(resumoMulher.minimo).toBe(2)
    expect(resumoMulher.abaixo).toBe(true)

    const umDomingoHomem = resumoDomingosMes(matheus, '2027-08-18', agosto.slice(1).map((data) => diaTrabalho(matheus, data)))
    expect(umDomingoHomem.folgas).toBe(1)
    expect(umDomingoHomem.abaixo).toBe(false)
  })
})

describe('evento longo e cobertura de intervalo', () => {
  it('sugere segundo colaborador do mesmo cargo e campus e orienta a cobertura', () => {
    const state = criarEstadoDemo()
    const matheus = { ...state.pessoas.find((p) => p.id === 'eq-16')!, horarioPadrao: horarioPadraoBase('8h') }
    const eventos = [{ horaInicio: '08:00', horaFim: '18:00' }]
    expect(eventoExcedeJornada(matheus, eventos)).toBe(true)

    const jornada = jornadaPelosEventos(matheus, '2027-08-19', eventos, [])
    expect(jornada?.eventoExcedeCarga).toBe(true)
    expect(jornada?.intervaloDuranteEvento).toBe(true)
    expect(jornada?.orientacaoIntervalo).toMatch(/segundo colaborador/)

    const segundo = sugerirSegundoColaborador({
      pessoa: matheus,
      data: '2027-08-19',
      pessoas: state.pessoas,
      escala: state.escala,
      eventos: state.solicitacoes,
    })
    expect(segundo).not.toBeNull()
    expect(segundo?.papel).toBe(matheus.papel)
    expect(segundo?.campus === matheus.campus || segundo?.campus === 'Ambos').toBe(true)
    expect(segundo?.id).not.toBe(matheus.id)

    const orientacao = orientacaoCoberturaIntervalo(matheus, segundo, jornada!.saida1, jornada!.entrada2)
    expect(orientacao).toContain('cobrir o intervalo')
    expect(orientacao).toContain(segundo!.apelido)
  })
})

describe('campus padrão em Locais / Técnica', () => {
  it('abre SL para Matheus, POA para Claiton e todos para a direção', () => {
    const state = criarEstadoDemo()
    const matheus = state.pessoas.find((p) => p.id === 'eq-16')!
    const claiton = state.pessoas.find((p) => p.id === 'eq-06')!
    expect(campusPadraoDaPessoa(matheus)).toBe('SL')
    expect(campusPadraoDaPessoa(claiton)).toBe('POA')
    expect(campusPadraoDaPessoa(state.pessoas.find((p) => p.id === 'eq-adriano')!)).toBe('')

    const locais = locaisParaEquipe(catalogs.locais).filter((l) => l.capacidade >= 30)
    const sl = locais.filter((l) => l.campus === 'SL' || l.campus === 'Ambos')
    const poa = locais.filter((l) => l.campus === 'POA' || l.campus === 'Ambos')
    expect(sl.length).toBeGreaterThan(0)
    expect(poa.length).toBeGreaterThan(0)
    expect(sl.every((l) => l.campus !== 'POA')).toBe(true)
    expect(poa.every((l) => l.campus !== 'SL')).toBe(true)
  })
})

describe('novo fluxo de solicitar, promoção, CC e e-mail [1366]', () => {
  it('começa por campus, local e tipo, e desvia Atividade de Aula para os Postos', () => {
    const iniciais = camposVisiveis({}, 1).map((field) => field.id)
    expect(iniciais[0]).toBe('campus')
    expect(iniciais).toContain('tipoFormulario')
    expect(LINK_POSTOS_AULA).toContain('forms.cloud.microsoft')
    expect(camposVisiveis({ campus: 'São Leopoldo' }, 1).map((field) => field.id)).toContain('localOficial')
  })

  it('consolida as 3 promoções com descritivo visível', () => {
    expect([...PROMOCOES]).toEqual([
      PROMOCAO_ORGANIZADORA,
      PROMOCAO_APOIADORA,
      PROMOCAO_COORGANIZADORA,
    ])
    expect(PROMOCAO_DESCRITIVOS[PROMOCAO_ORGANIZADORA]).toContain('100% Unisinos')
    expect(PROMOCAO_DESCRITIVOS[PROMOCAO_APOIADORA]).toContain('Cedência de espaço')
    expect(PROMOCAO_DESCRITIVOS[PROMOCAO_COORGANIZADORA]).toContain('Evento externo/parceria')
    expect(PROMOCOES).not.toContain('Unisinos patrocina')
  })

  it('exige CC direto para TI, UNITEC, DMR, DAPF e Reitoria', () => {
    for (const unidade of ['TI Corporativa', 'UNITEC - Unidade de Inovação e Tecnologia', 'DMR - Diretoria de Marketing e Relacionamento', 'DAPF - Diretoria de Administração, Pessoas e Finanças', 'Reitoria', 'Procuradoria']) {
      expect(unidadeExigeCcDireto(unidade)).toBe(true)
      expect(exigeCcDiretoNasRespostas({ unidadeResponsavel: unidade })).toBe(true)
      const visiveis = camposVisiveis({ unidadeResponsavel: unidade, promocao: PROMOCAO_ORGANIZADORA }, 2).map((field) => field.id)
      expect(visiveis).toContain('centroCustosNumeroDescritivo')
      expect(visiveis).toContain('centroCustosAutorizadoPor')
    }
    expect(unidadeAcademica('DGRAD - Diretoria Acadêmica de Graduação')).toBe(true)
    const academica = camposVisiveis({ unidadeResponsavel: 'DGRAD - Diretoria Acadêmica de Graduação', promocao: PROMOCAO_ORGANIZADORA }, 2).map((field) => field.id)
    expect(academica).not.toContain('centroCustosNumeroDescritivo')
  })

  it('gera o modelo [1366] para gacad-adm nas unidades acadêmicas', () => {
    const state = criarEstadoDemo()
    const evento = state.solicitacoes.find((item) => item.id === 'sol-16') as Solicitacao
    expect(evento.reservaId).toBe('1366')
    expect(eventoSegueGestaoAcademica(evento)).toBe(true)
    const email = montarEmailGestaoAcademica(evento)
    expect(email.para).toBe(EMAIL_GACAD)
    expect(email.assunto).toBe('[1366] Eventos Unisinos - Solicitação de reserva de espaço - Mesa redonda de Pesquisa 2027 - Sala CONSUN')
    expect(email.corpo).toContain('Boa tarde, colegas. @Gerência Acadêmica Administrativa segue orçamento da reserva para o dia 18/08/2027 referente ao evento: Mesa redonda de Pesquisa 2027.')
    expect(email.corpo).toContain('Aguardo aprovação e CC para confirmação do evento.')
    expect(email.corpo).toContain('Dados do Solicitante')
    expect(email.corpo).toContain('Montagem/Desmontagem')
    expect(email.mailto.startsWith('mailto:gacad-adm@unisinos.br')).toBe(true)

    const sessao = state.pessoas.find((p) => p.id === 'eq-sol')!
    const montada = montarSolicitacao({
      campus: 'São Leopoldo',
      localOficial: 'auditorio-biblioteca',
      tipoFormulario: 'Evento',
      formato: 'Presencial',
      unidadeResponsavel: 'UNITEC - Unidade de Inovação e Tecnologia',
      promocao: PROMOCAO_ORGANIZADORA,
      centroCustosNumeroDescritivo: 'CC-UNITEC-10',
      centroCustosAutorizadoPor: 'Gestão UNITEC',
      nomeEvento: 'Workshop UNITEC',
      data: '2027-09-01',
      horaInicio: '09:00',
      horaFim: '12:00',
    }, sessao, 'CE-2027-0999')
    expect(montada.centroCusto).toBe('CC-UNITEC-10')
    expect(montada.aprovadorCustoNome).toBe('Gestão UNITEC')
  })
})
