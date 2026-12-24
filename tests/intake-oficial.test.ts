import { describe, expect, it } from 'vitest'
import {
  AVISO_YOUTUBE,
  CONTROLE_MONITOR,
  CONTROLE_RECEPCIONISTA,
  INTAKE_FIELDS,
  camposVisiveis,
  etapasVisiveis,
} from '../src/config/intakeSchema'
import { montarSubatividades, validarEtapa } from '../src/lib/intakeFlow'
import type { IntakeAnswers } from '../src/types'

function ids(answers: IntakeAnswers, step?: 1 | 2 | 3 | 4 | 5) {
  return camposVisiveis(answers, step).map((field) => field.id)
}

const baseInterna: IntakeAnswers = {
  promocao: 'Unisinos organizadora',
  envolvimento: 'Sou solicitante da reserva e organizador',
  formato: 'Presencial',
  campus: 'São Leopoldo',
  localOficial: 'auditorio-biblioteca',
}

describe('ramificações do formulário oficial', () => {
  it('organizadora e coorganizadora pedem unidade/escola/curso e escondem o centro de custos da apoiadora', () => {
    for (const promocao of ['Unisinos Organizadora', 'Unisinos Coorganizadora (Interno/Externo)', 'Unisinos organizadora', 'Unisinos coorganizadora']) {
      const visiveis = ids({ promocao }, 2)
      expect(visiveis).toContain('nomeUnidadeEscolaCurso')
      expect(visiveis).not.toContain('centroCustosNumeroDescritivo')
      expect(visiveis).not.toContain('instituicaoCoorganizadora')
      expect(visiveis).not.toContain('centroCustosAutorizadoPor')
    }
  })

  it('apoiadora e patrocina pedem centro de custos, instituição e autorizador', () => {
    for (const promocao of ['Unisinos Apoiadora / Cedência', 'Unisinos apoiadora', 'Unisinos patrocina']) {
      const visiveis = ids({ promocao }, 2)
      expect(visiveis).toContain('centroCustosNumeroDescritivo')
      expect(visiveis).toContain('instituicaoCoorganizadora')
      expect(visiveis).toContain('centroCustosAutorizadoPor')
      expect(visiveis).not.toContain('nomeUnidadeEscolaCurso')
      expect(ids({ ...baseInterna, promocao, criarSite: 'Sim' })).not.toContain('criarSite')
      expect(etapasVisiveis({ ...baseInterna, promocao, criarSite: 'Sim' })).toEqual([1, 2, 3, 5])
    }
  })

  it('quem só solicita a reserva informa telefone e e-mail do organizador', () => {
    const direto = ids({ envolvimento: 'Sou solicitante da reserva e organizador' }, 2)
    expect(direto).not.toContain('organizadorTelefone')
    const apenas = ids({ envolvimento: 'Estou apenas solicitando a reserva' }, 2)
    expect(apenas).toContain('organizadorNome')
    expect(apenas).toContain('organizadorTelefone')
    expect(apenas).toContain('organizadorEmail')
  })

  it('Anfiteatro Padre Werner e Teatro Unisinos abrem ensaio, intervalo e palco', () => {
    for (const localOficial of ['anfiteatro-padre-werner', 'teatro-unisinos']) {
      const campus = localOficial === 'teatro-unisinos' ? 'Porto Alegre' : 'São Leopoldo'
      const fechado = ids({ ...baseInterna, campus, localOficial, teraEnsaio: 'Não', teraIntervalo: 'Não' }, 2)
      expect(fechado).toContain('teraEnsaio')
      expect(fechado).toContain('teraIntervalo')
      expect(fechado).toContain('pessoasPalco')
      expect(fechado).not.toContain('ensaioInicio')
      const aberto = ids({ ...baseInterna, campus, localOficial, teraEnsaio: 'Sim', teraIntervalo: 'Sim' }, 2)
      expect(aberto).toEqual(expect.arrayContaining(['ensaioInicio', 'ensaioFim', 'intervaloInicio', 'intervaloFim']))
    }
  })

  it('auditórios do 8º andar em POA abrem layout, divisórias e projeção', () => {
    const base = { formato: 'Presencial', campus: 'Porto Alegre', localOficial: 'auditorios-8-andar' }
    const fechado = ids({ ...base, abrirDivisorias: 'Não', precisaProjecao: 'Não' }, 2)
    expect(fechado).toEqual(expect.arrayContaining(['layoutSala', 'abrirDivisorias', 'precisaProjecao']))
    expect(fechado).not.toContain('modulosDivisorias')
    expect(fechado).not.toContain('teraEnsaio')
    const aberto = ids({ ...base, abrirDivisorias: 'Sim', precisaProjecao: 'Sim' }, 2)
    expect(aberto).toContain('modulosDivisorias')
    expect(aberto).toContain('modulosProjecao')
  })

  it('YouTube no formato híbrido pede o canal e não cria campo de senha', () => {
    const visiveis = ids({ formato: 'Híbrido', transmissaoVia: 'YouTube' }, 3)
    expect(visiveis).toContain('youtubeCanalUrl')
    expect(visiveis).toContain('avisoYoutube')
    expect(INTAKE_FIELDS.find((field) => field.id === 'avisoYoutube')?.label).toBe(AVISO_YOUTUBE)
    expect(INTAKE_FIELDS.some((field) => /senha|password|login/i.test(field.id))).toBe(false)
    expect(INTAKE_FIELDS.some((field) => field.type !== 'aviso' && /senha|password/i.test(field.label))).toBe(false)
    expect(ids({ formato: 'Híbrido', transmissaoVia: 'Microsoft Teams' }, 3)).not.toContain('youtubeCanalUrl')
  })

  it('criar site = Não pula as páginas 5 a 8', () => {
    const answers = { ...baseInterna, criarSite: 'Não' }
    expect(etapasVisiveis(answers)).toEqual([1, 2, 3, 5])
    expect(ids(answers, 4)).toEqual([])
  })

  it('controle diferente de Monitor pula os dados do monitor, e submissão = Não pula a página 8', () => {
    const comSite = { ...baseInterna, criarSite: 'Sim', controlePresenca: CONTROLE_RECEPCIONISTA, possuiSubmissao: 'Não' }
    expect(etapasVisiveis(comSite)).toEqual([1, 2, 3, 4, 5])
    const semMonitor = ids(comSite, 4)
    expect(semMonitor).toContain('siteCobranca')
    expect(semMonitor).not.toContain('monitor1Nome')
    expect(semMonitor).not.toContain('prazoSubmissao')
    const completo = ids({ ...comSite, controlePresenca: CONTROLE_MONITOR, possuiSubmissao: 'Sim' }, 4)
    expect(completo).toEqual(expect.arrayContaining(['monitor1Nome', 'monitor2Email', 'prazoSubmissao', 'cartaOrientador']))
  })

  it('montagem cria subatividades vinculadas e o palco acima de 100 pessoas é recusado', () => {
    const subs = montarSubatividades({
      ...baseInterna,
      data: '2027-05-10',
      precisaMontagem: 'Sim',
      dataMontagem: '2027-05-09',
      horaMontagem: '08:00',
      dataDesmontagem: '2027-05-10',
      horaDesmontagem: '22:00',
      localOficial: 'anfiteatro-padre-werner',
      teraEnsaio: 'Sim',
      ensaioInicio: '14:00',
      ensaioFim: '16:00',
    })
    expect(subs.map((item) => item.tipo)).toEqual(['montagem', 'desmontagem', 'ensaio'])
    expect(validarEtapa(2, {
      solicitanteNome: 'Ana Souza',
      telefone: '51999999999',
      solicitanteEmail: 'ana.souza@edu.unisinos.br',
      unidadeResponsavel: 'DGRAD - Diretoria Acadêmica de Graduação',
      promocao: 'Unisinos Organizadora',
      nomeUnidadeEscolaCurso: 'Administração',
      envolvimento: 'Sou solicitante da reserva e organizador',
      formato: 'Presencial',
      campus: 'São Leopoldo',
      localOficial: 'anfiteatro-padre-werner',
      teraEnsaio: 'Não',
      teraIntervalo: 'Não',
      pessoasPalco: 120,
      equipamentoExterno: 'Não',
      equipamentosEletricos220: 'Não',
    })).toMatch(/100/)
  })
})
