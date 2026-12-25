import {
  ANTECEDENCIA_MINIMA_DIAS,
  LOCAIS_POA,
  LOCAIS_SL,
  PROMOCAO_EXTERNA,
  UNIDADES_FORMULARIO,
  camposVisiveis,
  etapasVisiveis,
  type IntakeField,
} from '../config/intakeSchema'
import { localPorNome } from '../data/catalogs'
import { precisaAlertaAntecedencia } from './antecedencia'
import { linhasFornecedores as normalizarLinhasFornecedores } from './fornecedores'
import { quantidadeInternos, quantidadeOpcional, totalPrevistoParticipantes } from './publicoEvento'
import { defaultsAtencao, regraAprovacao, solicitanteInformaCentroCusto, validarCentroCustoSolicitante } from './workflow'
import { exigeCcDiretoNasRespostas, unidadeAcademica } from './centroCustoUnidade'
import type {
  Campus,
  Formato,
  IntakeAnswers,
  IntakeValue,
  LinhaCorpoDocente,
  LinhaFornecedor,
  LinhaProgramacao,
  Pessoa,
  Solicitacao,
  SubatividadeEvento,
} from '../types'

export function contextoAprovacao(answers: IntakeAnswers): IntakeAnswers {
  const tipo = mapearTipoFormulario(String(answers.tipoFormulario ?? ''))
  const aprovacao = tipo.ehFormatura ? 'gestao_academica' : (answers.tipoFormulario ? regraAprovacao(tipo.tipo) : '')
  return { ...answers, tipoAprovacao: aprovacao, ehFormatura: tipo.ehFormatura }
}

export function mapearTipoFormulario(tipoFormulario: string): { tipo: string; ehFormatura: boolean } {
  if (tipoFormulario === 'Atividade de Aula') return { tipo: 'Atividade de Aula', ehFormatura: false }
  if (tipoFormulario === 'Formatura') return { tipo: 'Institucional', ehFormatura: true }
  return { tipo: 'Institucional', ehFormatura: false }
}

export function mapearCampus(campus: string, formato: string): Campus {
  if (formato === 'Online' || campus === 'Online') return 'Online'
  if (campus === 'Porto Alegre') return 'POA'
  return 'SL'
}

export function siglaUnidade(unidade: string): string {
  return UNIDADES_FORMULARIO.find((item) => item.value === unidade)?.sigla ?? unidade
}

export function localDoFormulario(answers: IntakeAnswers): { localId: string; localNome: string } {
  if (mapearCampus(String(answers.campus ?? ''), String(answers.formato ?? '')) === 'Online') {
    return { localId: 'loc-001', localNome: 'Online' }
  }
  const campus = String(answers.campus ?? '')
  const lista = campus === 'Porto Alegre' ? LOCAIS_POA : LOCAIS_SL
  const escolhido = lista.find((item) => item.value === answers.localOficial)
  if (!escolhido || escolhido.value === 'outra') {
    const nome = String(answers.localOutro || 'A definir')
    const catalogo = localPorNome(nome)
    return { localId: catalogo?.id ?? 'loc-001', localNome: nome }
  }
  const catalogo = localPorNome(escolhido.catalogo)
  return { localId: catalogo?.id ?? 'loc-001', localNome: escolhido.label }
}

export function linhasProgramacao(value: IntakeValue | undefined): LinhaProgramacao[] {
  return Array.isArray(value) ? value as LinhaProgramacao[] : []
}

export function linhasCorpoDocente(value: IntakeValue | undefined): LinhaCorpoDocente[] {
  return Array.isArray(value) ? value as LinhaCorpoDocente[] : []
}

export function linhasFornecedores(value: IntakeValue | undefined): LinhaFornecedor[] {
  return normalizarLinhasFornecedores(value)
}

function vazio(value: IntakeValue | undefined): boolean {
  if (value === undefined || value === null || value === '') return true
  if (Array.isArray(value)) return value.length === 0
  return false
}

function linhasPreenchidas(field: IntakeField, value: IntakeValue | undefined): boolean {
  if (field.type === 'programacao') {
    return linhasProgramacao(value).some((linha) => linha.nome.trim() && linha.data.trim())
  }
  if (field.type === 'multiselect') return Array.isArray(value) && value.length > 0
  return !vazio(value)
}

export function validarEtapa(step: 1 | 2 | 3 | 4 | 5, answers: IntakeAnswers): string | null {
  const contexto = contextoAprovacao(answers)
  for (const field of camposVisiveis(contexto, step)) {
    if (field.type === 'aviso' || field.type === 'link') continue
    if (!field.required) continue
    const value = answers[field.id]
    if (field.type === 'checkbox') {
      if (!value) return `Marque: ${field.label}`
      continue
    }
    if (!linhasPreenchidas(field, value)) return `Preencha: ${field.label}`
    if (field.maxLines && String(value).split('\n').length > field.maxLines) {
      return `${field.label}: use no máximo ${field.maxLines} linhas.`
    }
  }
  if (answers.pessoasPalco !== undefined && answers.pessoasPalco !== '' && Number(answers.pessoasPalco) > 100) {
    return 'A previsão de pessoas no palco não pode passar de 100 ao mesmo tempo.'
  }
  if (step === 3 && answers.participantesInternos !== undefined && answers.participantesInternos !== '' && quantidadeInternos(answers.participantesInternos) < 1) {
    return 'Informe o número de participantes internos.'
  }
  if (step === 4) {
    const linhas = linhasProgramacao(answers.programacaoLinhas)
    if (!linhas.some((linha) => linha.nome.trim() && linha.data.trim() && linha.inicio.trim() && linha.fim.trim())) {
      return 'Inclua ao menos uma atividade na programação, com nome, data e horários.'
    }
  }
  return null
}

export function proximaEtapa(step: 1 | 2 | 3 | 4 | 5, answers: IntakeAnswers): 1 | 2 | 3 | 4 | 5 {
  const etapas = etapasVisiveis(answers)
  const idx = etapas.indexOf(step)
  return etapas[Math.min(idx + 1, etapas.length - 1)] ?? 5
}

export function etapaAnterior(step: 1 | 2 | 3 | 4 | 5, answers: IntakeAnswers): 1 | 2 | 3 | 4 | 5 {
  const etapas = etapasVisiveis(answers)
  const idx = etapas.indexOf(step)
  return etapas[Math.max(idx - 1, 0)] ?? 1
}

export function montarSubatividades(answers: IntakeAnswers): SubatividadeEvento[] {
  const localNome = localDoFormulario(answers).localNome
  const itens: SubatividadeEvento[] = []
  if (answers.precisaMontagem === 'Sim') {
    itens.push({
      id: crypto.randomUUID(),
      tipo: 'montagem',
      data: String(answers.dataMontagem || answers.data || ''),
      horaInicio: answers.horaMontagem ? String(answers.horaMontagem) : undefined,
      localNome,
    })
    itens.push({
      id: crypto.randomUUID(),
      tipo: 'desmontagem',
      data: String(answers.dataDesmontagem || answers.data || ''),
      horaInicio: answers.horaDesmontagem ? String(answers.horaDesmontagem) : undefined,
      localNome,
    })
  }
  if (answers.teraEnsaio === 'Sim') {
    itens.push({
      id: crypto.randomUUID(),
      tipo: 'ensaio',
      data: String(answers.data || ''),
      horaInicio: answers.ensaioInicio ? String(answers.ensaioInicio) : undefined,
      horaFim: answers.ensaioFim ? String(answers.ensaioFim) : undefined,
      localNome,
    })
  }
  return itens
}

export function montarSolicitacao(answers: IntakeAnswers, sessao: Pessoa, protocolo: string): Solicitacao {
  const mapeado = mapearTipoFormulario(String(answers.tipoFormulario ?? ''))
  const att = defaultsAtencao(mapeado.tipo, mapeado.ehFormatura)
  const local = localDoFormulario(answers)
  const externa = PROMOCAO_EXTERNA.includes(String(answers.promocao ?? ''))
  const ccDireto = exigeCcDiretoNasRespostas(answers)
  const centroCusto = ccDireto || externa
    ? String(answers.centroCustosNumeroDescritivo || answers.centroCusto || '')
    : (answers.centroCusto ? String(answers.centroCusto) : undefined)
  const observacoes = [
    answers.maisDatasHorarios ? `Outras datas: ${answers.maisDatasHorarios}` : '',
    answers.teraIntervalo === 'Sim' ? `Intervalo: ${answers.intervaloInicio}–${answers.intervaloFim}` : '',
    answers.coffee === 'Sim' ? `Coffee/coquetel: ${answers.coffeeHorario}` : '',
    answers.tipoOutro ? `Tipo informado: ${answers.tipoOutro}` : '',
  ].filter(Boolean).join(' · ')

  return {
    id: crypto.randomUUID(),
    protocolo,
    status: 'solicitado',
    tipo: mapeado.tipo,
    nomeEvento: String(answers.nomeEvento || ''),
    campus: mapearCampus(String(answers.campus ?? ''), String(answers.formato ?? '')),
    data: String(answers.data || ''),
    horaInicio: String(answers.horaInicio || ''),
    horaFim: String(answers.horaFim || ''),
    montagemInicio: answers.horaMontagem ? String(answers.horaMontagem) : undefined,
    desmontagem: answers.horaDesmontagem ? String(answers.horaDesmontagem) : undefined,
    localId: local.localId,
    localNome: local.localNome,
    publicoEstimado: totalPrevistoParticipantes(answers.participantesInternos ?? answers.publicoEstimado, answers.participantesExternos),
    formato: (answers.formato as Formato) || 'Presencial',
    solicitanteId: sessao.papel === 'solicitante' ? sessao.id : 'eq-sol',
    solicitanteNome: String(answers.solicitanteNome || sessao.nome),
    solicitanteEmail: String(answers.solicitanteEmail || sessao.email),
    unidade: siglaUnidade(String(answers.unidadeResponsavel || '')),
    cursoArea: String(answers.nomeUnidadeEscolaCurso || answers.instituicaoCoorganizadora || ''),
    centroCusto: centroCusto || undefined,
    aprovadorCustoNome: ccDireto || externa ? String(answers.centroCustosAutorizadoPor || answers.aprovadorCustoNome || '') : (answers.aprovadorCustoNome ? String(answers.aprovadorCustoNome) : undefined),
    aprovadorCustoSetor: ccDireto || externa ? String(answers.instituicaoCoorganizadora || answers.unidadeResponsavel || '') : (answers.aprovadorCustoSetor ? String(answers.aprovadorCustoSetor) : undefined),
    aprovadorCustoEmail: ccDireto || externa ? String(answers.solicitanteEmail || sessao.email) : (answers.aprovadorCustoEmail ? String(answers.aprovadorCustoEmail) : undefined),
    nivelAtencao: att.nivelAtencaoPadrao,
    janelaAntes: att.janelaAntesPadrao,
    janelaDepois: att.janelaDepoisPadrao,
    equipeExecucaoIds: [],
    precisaLimpeza: false,
    limpezaSolicitada: false,
    origem: 'interno',
    precisaMobiliario: answers.abrirDivisorias === 'Sim' || Boolean(answers.layoutSala),
    mobiliarioSolicitado: false,
    ehFormatura: mapeado.ehFormatura,
    temInscricao: answers.eventoInscricoes === 'Sim',
    aberturaPortas: answers.aberturaSala ? String(answers.aberturaSala) : undefined,
    horarioObservacao: observacoes || undefined,
    subatividades: montarSubatividades(answers),
    promocao: answers.promocao ? String(answers.promocao) : undefined,
    unidadeResponsavel: answers.unidadeResponsavel ? String(answers.unidadeResponsavel) : undefined,
    participantesInternos: quantidadeInternos(answers.participantesInternos ?? answers.publicoEstimado),
    participantesExternos: quantidadeOpcional(answers.participantesExternos),
    criarSite: answers.criarSite === 'Sim',
    programacaoEvento: linhasProgramacao(answers.programacaoLinhas),
    corpoDocente: linhasCorpoDocente(answers.corpoDocenteLinhas),
    fornecedores: linhasFornecedores(answers.fornecedores),
    formularioOficial: answers,
    respostas: answers,
    criadoEm: new Date().toISOString(),
    atualizadoEm: new Date().toISOString(),
    historico: [{
      id: crypto.randomUUID(),
      quando: new Date().toISOString(),
      quemId: sessao.id,
      quemNome: sessao.nome,
      acao: 'Solicitado',
      detalhe: 'Pedido enviado pelo formulário oficial de reserva',
    }],
  }
}

export function validarEnvio(sol: Solicitacao): string | null {
  if (unidadeAcademica(sol.unidadeResponsavel || sol.unidade)) return null
  if (exigeCcDiretoNasRespostas({ unidadeResponsavel: sol.unidadeResponsavel || sol.unidade })) {
    if (!sol.centroCusto?.trim()) return 'Informe o número e descritivo do Centro de Custos.'
    if (!sol.aprovadorCustoNome?.trim()) return 'Informe quem autorizou o Centro de Custos.'
    return null
  }
  if (solicitanteInformaCentroCusto(sol.tipo) && !sol.ehFormatura) {
    return validarCentroCustoSolicitante(sol)
  }
  return null
}

export function foraDoPrazo(data: string | undefined): boolean {
  return precisaAlertaAntecedencia(data)
}

export { ANTECEDENCIA_MINIMA_DIAS }
