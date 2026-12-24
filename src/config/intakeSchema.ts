/**
 * Questionário declarativo da solicitação.
 * Para trocar pelas ~50 perguntas oficiais do Matheus, edite SOMENTE este arquivo:
 * textos, obrigatoriedade, etapa, tipo e condição (`showIf`).
 */
import { catalogs } from '../data/catalogs'

export type FieldType = 'text' | 'email' | 'tel' | 'number' | 'date' | 'time' | 'textarea' | 'select' | 'checkbox' | 'multiselect'

export interface ShowIf {
  field: string
  equals?: string | boolean | number
  in?: Array<string | boolean | number>
  truthy?: boolean
}

export interface IntakeField {
  id: string
  step: 1 | 2 | 3 | 4 | 5
  label: string
  type: FieldType
  required?: boolean
  placeholder?: string
  help?: string
  options?: { value: string; label: string }[]
  optionsFrom?: 'tipos' | 'campi' | 'formatos' | 'unidades' | 'cursos' | 'locais' | 'acompanhamento'
  showIf?: ShowIf | ShowIf[]
}

export interface IntakeStep {
  id: 1 | 2 | 3 | 4 | 5
  title: string
  subtitle: string
}

export const INTAKE_STEPS: IntakeStep[] = [
  { id: 1, title: 'Solicitante', subtitle: 'Quem pede e qual o tipo de evento' },
  { id: 2, title: 'Evento', subtitle: 'Nome, público, formato e descrição' },
  { id: 3, title: 'Data e espaço', subtitle: 'Quando, onde e horários de montagem' },
  { id: 4, title: 'Necessidades', subtitle: 'Só aparece o que se aplica ao seu evento' },
  { id: 5, title: 'Custos e revisão', subtitle: 'Centro de custo ou aviso da Gestão Acadêmica' },
]

const tiposOpts = catalogs.tipos.map((t) => ({ value: t.nome, label: t.nome }))
const campiOpts = catalogs.campi.map((c) => ({ value: c, label: c }))
const formatosOpts = catalogs.formatos.map((c) => ({ value: c, label: c }))
const unidadesOpts = catalogs.unidades.map((c) => ({ value: c, label: c }))
const cursosOpts = catalogs.cursos.map((c) => ({ value: c.nome, label: c.nome }))
const acompOpts = catalogs.acompanhamento.map((c) => ({ value: c, label: c }))

export const INTAKE_FIELDS: IntakeField[] = [
  { id: 'solicitanteNome', step: 1, label: 'Nome do solicitante', type: 'text', required: true },
  { id: 'solicitanteEmail', step: 1, label: 'E-mail institucional', type: 'email', required: true },
  { id: 'telefone', step: 1, label: 'Ramal ou celular', type: 'tel', required: true },
  { id: 'unidade', step: 1, label: 'Unidade demandante', type: 'select', required: true, options: unidadesOpts },
  { id: 'cursoArea', step: 1, label: 'Curso / área', type: 'select', required: true, options: cursosOpts },
  { id: 'setor', step: 1, label: 'Setor ou escola', type: 'text', required: true },
  { id: 'tipo', step: 1, label: 'Tipo de evento', type: 'select', required: true, options: tiposOpts, help: 'O tipo define se a aprovação passa pela Gestão Acadêmica ou se você informa o Centro de Custo.' },
  { id: 'ehFormatura', step: 1, label: 'É formatura?', type: 'checkbox', help: 'Formatura usa a flag de categoria, sem entrar na lista de Tipos.' },
  { id: 'proponente', step: 1, label: 'Proponente responsável', type: 'text', required: true },
  { id: 'responsavelDiaContato', step: 1, label: 'Responsável no dia (contato)', type: 'text', required: true },

  { id: 'nomeEvento', step: 2, label: 'Nome do evento', type: 'text', required: true },
  { id: 'formato', step: 2, label: 'Formato', type: 'select', required: true, options: formatosOpts },
  { id: 'publicoEstimado', step: 2, label: 'Público presencial estimado', type: 'number', required: true },
  { id: 'publicoOnline', step: 2, label: 'Público online estimado', type: 'number', showIf: { field: 'formato', in: ['Online', 'Híbrido'] } },
  { id: 'descricao', step: 2, label: 'Descrição / objetivo', type: 'textarea', required: true },
  { id: 'programacao', step: 2, label: 'Programação resumida', type: 'textarea' },
  { id: 'convidadosExternos', step: 2, label: 'Haverá convidados externos?', type: 'checkbox' },
  { id: 'listaConvidados', step: 2, label: 'Principais convidados', type: 'textarea', showIf: { field: 'convidadosExternos', truthy: true } },
  { id: 'inscricao', step: 2, label: 'Haverá inscrição prévia?', type: 'checkbox' },
  { id: 'linkInscricao', step: 2, label: 'Link de inscrição (se já existir)', type: 'text', showIf: { field: 'inscricao', truthy: true } },
  { id: 'pesquisaSatisfacao', step: 2, label: 'Enviar pesquisa de satisfação?', type: 'select', options: [{ value: 'Sim', label: 'Sim' }, { value: 'Não', label: 'Não' }, { value: 'N/A', label: 'N/A' }] },

  { id: 'campus', step: 3, label: 'Campus', type: 'select', required: true, options: campiOpts },
  { id: 'data', step: 3, label: 'Data do evento', type: 'date', required: true },
  { id: 'horaInicio', step: 3, label: 'Início do evento', type: 'time', required: true },
  { id: 'horaFim', step: 3, label: 'Término do evento', type: 'time', required: true },
  { id: 'precisaMontagem', step: 3, label: 'Precisa de montagem prévia?', type: 'checkbox' },
  { id: 'montagemInicio', step: 3, label: 'Início da montagem', type: 'time', showIf: { field: 'precisaMontagem', truthy: true } },
  { id: 'montagemFim', step: 3, label: 'Fim da montagem', type: 'time', showIf: { field: 'precisaMontagem', truthy: true } },
  { id: 'precisaEnsaio', step: 3, label: 'Haverá ensaio?', type: 'checkbox' },
  { id: 'ensaioInicio', step: 3, label: 'Início do ensaio', type: 'time', showIf: { field: 'precisaEnsaio', truthy: true } },
  { id: 'ensaioFim', step: 3, label: 'Fim do ensaio', type: 'time', showIf: { field: 'precisaEnsaio', truthy: true } },
  { id: 'aberturaPortas', step: 3, label: 'Abertura de portas', type: 'time' },
  { id: 'precisaDesmontagem', step: 3, label: 'Precisa de desmontagem?', type: 'checkbox' },
  { id: 'desmontagem', step: 3, label: 'Horário da desmontagem', type: 'time', showIf: { field: 'precisaDesmontagem', truthy: true } },
  { id: 'localId', step: 3, label: 'Local preferencial', type: 'select', required: true, optionsFrom: 'locais', help: 'A lista sugere salas do campus com capacidade e sem conflito, incluindo buffer de montagem.' },
  { id: 'localOutro', step: 3, label: 'Outro local (se não estiver na lista)', type: 'text' },
  { id: 'cienteForaPrazo', step: 3, label: 'Estou ciente de que o pedido está com menos de 15 dias', type: 'checkbox' },

  { id: 'precisaAV', step: 4, label: 'Precisa de apoio audiovisual?', type: 'checkbox' },
  { id: 'microfone', step: 4, label: 'Microfones', type: 'checkbox', showIf: { field: 'precisaAV', truthy: true } },
  { id: 'projetor', step: 4, label: 'Projetor / TV', type: 'checkbox', showIf: { field: 'precisaAV', truthy: true } },
  { id: 'somAmbiente', step: 4, label: 'Sonorização', type: 'checkbox', showIf: { field: 'precisaAV', truthy: true } },
  { id: 'iluminacao', step: 4, label: 'Iluminação cênica', type: 'checkbox', showIf: { field: 'precisaAV', truthy: true } },
  { id: 'notebook', step: 4, label: 'Notebook / passador', type: 'checkbox', showIf: { field: 'precisaAV', truthy: true } },
  { id: 'precisaTransmissao', step: 4, label: 'Precisa de transmissão ou chamada online?', type: 'checkbox', showIf: { field: 'formato', in: ['Online', 'Híbrido'] } },
  { id: 'plataforma', step: 4, label: 'Plataforma', type: 'select', options: [{ value: 'Teams', label: 'Microsoft Teams' }, { value: 'YouTube', label: 'YouTube' }], showIf: { field: 'precisaTransmissao', truthy: true }, help: 'O link será gerado pela produção.' },
  { id: 'gravacao', step: 4, label: 'Precisa de gravação?', type: 'checkbox', showIf: { field: 'precisaTransmissao', truthy: true } },
  { id: 'acompanhamento', step: 4, label: 'Acompanhamento necessário', type: 'select', options: acompOpts },
  { id: 'estiloMontagem', step: 4, label: 'Estilo de montagem da sala', type: 'select', options: [
    { value: 'auditorio', label: 'Auditório' },
    { value: 'escolar', label: 'Escolar' },
    { value: 'espinha', label: 'Espinha de peixe' },
    { value: 'u', label: 'Formato U' },
    { value: 'coquetel', label: 'Coquetel' },
    { value: 'livre', label: 'Livre / exposição' },
  ] },
  { id: 'precisaLimpeza', step: 4, label: 'O espaço precisará de limpeza extra?', type: 'checkbox' },
  { id: 'precisaMobiliario', step: 4, label: 'Haverá movimentação de mobiliário?', type: 'checkbox' },
  { id: 'coffee', step: 4, label: 'Haverá coffee break?', type: 'checkbox' },
  { id: 'coffeeDetalhe', step: 4, label: 'Detalhes do coffee (horário, quantidade)', type: 'text', showIf: { field: 'coffee', truthy: true } },
  { id: 'estacionamento', step: 4, label: 'Precisa de orientação de estacionamento?', type: 'checkbox' },
  { id: 'acessibilidade', step: 4, label: 'Há demanda de acessibilidade?', type: 'checkbox' },
  { id: 'acessibilidadeDetalhe', step: 4, label: 'Descreva a demanda de acessibilidade', type: 'textarea', showIf: { field: 'acessibilidade', truthy: true } },
  { id: 'credenciamento', step: 4, label: 'Precisa de credenciamento?', type: 'checkbox' },
  { id: 'fotografia', step: 4, label: 'Precisa de registro fotográfico?', type: 'checkbox' },
  { id: 'materialGrafico', step: 4, label: 'Haverá material gráfico / sinalização?', type: 'checkbox' },
  { id: 'observacoes', step: 4, label: 'Observações operacionais', type: 'textarea' },
  { id: 'cienteFreelancer', step: 4, label: 'Estou ciente de possível custo adicional de freelancer', type: 'checkbox' },

  { id: 'centroCusto', step: 5, label: 'Centro de Custo (CC)', type: 'text', required: true, showIf: { field: 'tipoAprovacao', equals: 'solicitante' }, help: 'Você deve saber qual CC será utilizado.' },
  { id: 'aprovadorCustoNome', step: 5, label: 'Quem está aprovando esse custo (nome)', type: 'text', required: true, showIf: { field: 'tipoAprovacao', equals: 'solicitante' } },
  { id: 'aprovadorCustoSetor', step: 5, label: 'Setor de quem aprova o custo', type: 'text', required: true, showIf: { field: 'tipoAprovacao', equals: 'solicitante' } },
  { id: 'aprovadorCustoEmail', step: 5, label: 'E-mail de quem aprova o custo', type: 'email', required: true, showIf: { field: 'tipoAprovacao', equals: 'solicitante' } },
  { id: 'avisoGestao', step: 5, label: 'Este tipo segue para aprovação da Gestão Acadêmica. O sistema gera o Excel padrão para anexar no e-mail.', type: 'checkbox', showIf: { field: 'tipoAprovacao', equals: 'gestao_academica' } },
  { id: 'confirmacaoEnvio', step: 5, label: 'Confirmo que as informações estão corretas', type: 'checkbox', required: true },
]

export function fieldVisible(field: IntakeField, answers: Record<string, unknown>): boolean {
  if (!field.showIf) return true
  const rules = Array.isArray(field.showIf) ? field.showIf : [field.showIf]
  return rules.every((rule) => {
    const value = answers[rule.field]
    if (rule.truthy) return Boolean(value)
    if (rule.in) return rule.in.includes(value as string)
    if (rule.equals !== undefined) return value === rule.equals
    return true
  })
}

export const DRAFT_KEY = 'cordeventos-v2-intake-draft'
