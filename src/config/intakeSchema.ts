/**
 * Questionário do Formulário Oficial de Reserva de Espaço (páginas 1 a 9).
 * Textos, obrigatoriedade, etapa e condição (`showIf`) ficam neste arquivo.
 * O assistente pula etapas e campos que não se aplicam ao pedido.
 */
import { exigeCcDiretoNasRespostas, unidadeAcademica } from '../lib/centroCustoUnidade'
import type { IntakeAnswers } from '../types'

export type FieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'number'
  | 'date'
  | 'time'
  | 'textarea'
  | 'select'
  | 'simnao'
  | 'checkbox'
  | 'multiselect'
  | 'programacao'
  | 'corpoDocente'
  | 'fornecedores'
  | 'arquivos'
  | 'aviso'
  | 'link'

export interface ShowIf {
  field: string
  equals?: string | boolean | number
  notEquals?: string | boolean | number
  in?: Array<string | boolean | number>
  notIn?: Array<string | boolean | number>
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
  href?: string
  section?: string
  maxLines?: number
  options?: { value: string; label: string }[]
  showIf?: ShowIf | ShowIf[]
}

export interface IntakeStep {
  id: 1 | 2 | 3 | 4 | 5
  title: string
  subtitle: string
}

export const ANTECEDENCIA_MINIMA_DIAS = 10

export const AVISO_ABERTURA = {
  titulo: 'Antecedência mínima de 10 dias',
  texto: 'Pedidos com menos de 10 dias só seguem com ciência do solicitante. Urgências: fale com o setor de Eventos.',
  sl: 'Campus SL: (51) 8055-4958 (WhatsApp) · (51) 3591-1122 ramais 3309 e 3332',
  poa: 'Campus POA: (51) 9712-9241 (WhatsApp) · (51) 3591-1122 ramais 3870 e 3872',
}

export const UNIDADES_FORMULARIO = [
  { value: 'Procuradoria', label: 'Procuradoria', sigla: 'REITORIA' },
  { value: 'Reitoria', label: 'Reitoria', sigla: 'REITORIA' },
  { value: 'DGRAD - Diretoria Acadêmica de Graduação', label: 'DGRAD - Diretoria Acadêmica de Graduação', sigla: 'DGRAD' },
  { value: 'DAPF - Diretoria de Administração, Pessoas e Finanças', label: 'DAPF - Diretoria de Administração, Pessoas e Finanças', sigla: 'DAPF' },
  { value: 'DPPGI - Diretoria de Pesquisa, Pós-Graduação e Inovação', label: 'DPPGI - Diretoria de Pesquisa, Pós-Graduação e Inovação', sigla: 'DPPGI' },
  { value: 'DEC - Diretoria de Educação Continuada', label: 'DEC - Diretoria de Educação Continuada', sigla: 'DEC' },
  { value: 'DMR - Diretoria de Marketing e Relacionamento', label: 'DMR - Diretoria de Marketing e Relacionamento', sigla: 'DMR' },
  { value: 'UNITEC - Unidade de Inovação e Tecnologia', label: 'UNITEC - Unidade de Inovação e Tecnologia', sigla: 'UNITEC' },
  { value: 'TI Corporativa', label: 'TI Corporativa', sigla: 'UNITEC' },
] as const

export const PROMOCAO_ORGANIZADORA = 'Unisinos Organizadora'
export const PROMOCAO_APOIADORA = 'Unisinos Apoiadora / Cedência'
export const PROMOCAO_COORGANIZADORA = 'Unisinos Coorganizadora (Interno/Externo)'

export const PROMOCOES = [
  PROMOCAO_ORGANIZADORA,
  PROMOCAO_APOIADORA,
  PROMOCAO_COORGANIZADORA,
] as const

export const PROMOCAO_INTERNA = [
  PROMOCAO_ORGANIZADORA,
  PROMOCAO_COORGANIZADORA,
  'Unisinos organizadora',
  'Unisinos coorganizadora',
]
export const PROMOCAO_EXTERNA = [
  PROMOCAO_APOIADORA,
  'Unisinos apoiadora',
  'Unisinos patrocina',
]

export const PROMOCAO_DESCRITIVOS: Record<string, string> = {
  [PROMOCAO_ORGANIZADORA]: '100% Unisinos — local, organização e operação técnica pela equipe Unisinos; o produtor alinha todas as necessidades.',
  'Unisinos organizadora': '100% Unisinos — local, organização e operação técnica pela equipe Unisinos; o produtor alinha todas as necessidades.',
  [PROMOCAO_APOIADORA]: 'Cedência de espaço / parceria — a Unisinos cede o espaço (sem operação técnica interna; técnicos acompanham, mas a operação vem de fora/freelancer, salvo demandas combinadas).',
  'Unisinos apoiadora': 'Cedência de espaço / parceria — a Unisinos cede o espaço (sem operação técnica interna; técnicos acompanham, mas a operação vem de fora/freelancer, salvo demandas combinadas).',
  'Unisinos patrocina': 'Cedência de espaço / parceria — a Unisinos cede o espaço (sem operação técnica interna; técnicos acompanham, mas a operação vem de fora/freelancer, salvo demandas combinadas).',
  [PROMOCAO_COORGANIZADORA]: 'Evento externo/parceria com operação e/ou outras demandas internas (ou somente parceria Unisinos, conforme alinhamento).',
  'Unisinos coorganizadora': 'Evento externo/parceria com operação e/ou outras demandas internas (ou somente parceria Unisinos, conforme alinhamento).',
}

export const LINK_POSTOS_AULA = 'https://forms.cloud.microsoft/pages/responsepage.aspx?id=Kiu3yTQLJUS5x8JFnsAVH4--I2uypo9Ll4HbZg6mHMlUQjFRUEcxNUZZODlaMEpMUzdVSEFJSkNETy4u&route=shorturl'

export const ENVOLVIMENTOS = [
  'Sou solicitante da reserva e organizador',
  'Estou apenas solicitando a reserva',
] as const

export const CAMPI_FORMULARIO = [
  { value: 'São Leopoldo', label: 'São Leopoldo' },
  { value: 'Porto Alegre', label: 'Porto Alegre' },
  { value: 'Online', label: 'Online' },
] as const

export const LOCAIS_SL = [
  { value: 'anfiteatro-padre-werner', label: 'Anfiteatro Padre Werner - 700 lugares', catalogo: 'Anfiteatro Padre Werner', palco: true },
  { value: 'auditorio-biblioteca', label: 'Auditório Biblioteca - 250 lugares', catalogo: 'Auditório Biblioteca', palco: false },
  { value: 'auditorio-papa-francisco', label: 'Auditório Papa Francisco - 290 lugares', catalogo: 'Auditório Papa Francisco', palco: false },
  { value: 'claraboia-biblioteca', label: 'Claraboia da Biblioteca', catalogo: 'Claraboia da Biblioteca', palco: false },
  { value: 'outra', label: 'Outra', catalogo: '', palco: false },
] as const

export const LOCAIS_POA = [
  { value: 'andar-b-saguao', label: 'Andar B - Saguão da Biblioteca', catalogo: 'Saguão da Biblioteca', palco: false },
  { value: 'auditorios-8-andar', label: 'Auditórios do 8º andar - 40 participantes por sala', catalogo: 'TEDU 803', palco: false },
  { value: 'espaco-verissimo', label: 'Espaço Luís Fernando Veríssimo', catalogo: 'Espaço Luis Fernando Veríssimo', palco: false },
  { value: 'teatro-unisinos', label: 'Teatro Unisinos - 474 lugares', catalogo: 'Teatro Unisinos', palco: true },
  { value: 'outra', label: 'Outra', catalogo: '', palco: false },
] as const

export const LOCAIS_PALCO = ['anfiteatro-padre-werner', 'teatro-unisinos']
export const LOCAL_OITAVO_ANDAR = 'auditorios-8-andar'

export const TIPOS_FORMULARIO = ['Evento', 'Atividade de Aula', 'Formatura', 'Orquestra', 'Outros'] as const

export const CONTROLES_ACESSO = ['Ingressos', 'Convite Físico', 'Credenciamento na chegada', 'Lista de Presença'] as const

export const ESCOLAS_SITE = ['Humanidades', 'Saúde', 'Indústria Criativa', 'Direito', 'Gestão e Negócios', 'Politécnica'] as const

export const MODULOS_8_ANDAR = ['Módulo 1', 'Módulo 2', 'Módulo 3', 'Módulo 4'] as const

export const CONTROLE_MONITOR = 'Monitor na recepção (1 a cada 60 participantes)'
export const CONTROLE_RECEPCIONISTA = 'Recepcionista (com custo para o evento)'
export const CONTROLE_ONLINE = 'Sem necessidade - Evento Online'

export const TIPOS_PARTICIPACAO = [
  'Apoio a comissão organizadora',
  'Avaliador(a)',
  'Coordenador(a) de grupo de trabalho',
  'Coordenador(a) do Evento',
  'Debatedor(a)',
  'Expositor(a)',
  'Mediador(a)',
  'Membro da comissão organizadora',
  'Painelista',
  'Palestrante',
] as const

export const TIPOS_ATIVIDADE_PROGRAMACAO = [
  'Abertura',
  'Palestra',
  'Painel',
  'Mesa-redonda',
  'Oficina',
  'Workshop',
  'Minicurso',
  'Apresentação de trabalho',
  'Talk',
  'Encerramento',
] as const

export const CABECALHOS_PROGRAMACAO = ['Nome da atividade', 'Data', 'Início', 'Fim', 'Local', 'Palestrante', 'Mediador'] as const
export const CABECALHOS_CORPO_DOCENTE = ['RA (apenas alunos graduação)', 'Nome Completo', 'E-mail', 'Tipo de Participação', 'Carga horária'] as const

export const AVISO_YOUTUBE = 'Por segurança, não informe senhas aqui — a chave/acesso da transmissão é alinhada diretamente com a equipe técnica.'
export const AVISO_LISTA_CPF = 'A lista com nome e CPF dos participantes externos deve ser enviada até 72h antes do evento.'
export const AVISO_EVEN3 = 'Para certificação de trabalhos, a submissão deve ser feita no Even3.'
export const LINK_DIVULGACAO = 'http://solicitacoes.agexcom.com.br/'

const simNao = [
  { value: 'Sim', label: 'Sim' },
  { value: 'Não', label: 'Não' },
]

function opts(values: readonly string[]) {
  return values.map((value) => ({ value, label: value }))
}

export const INTAKE_STEPS: IntakeStep[] = [
  { id: 1, title: 'Local e tipo', subtitle: 'Campus, espaço e tipo de atividade' },
  { id: 2, title: 'Solicitante e promoção', subtitle: 'Quem pede, unidade e papel da Unisinos' },
  { id: 3, title: 'Dados do evento', subtitle: 'Data, público, formato e operação' },
  { id: 4, title: 'Site e certificação', subtitle: 'Só aparece se o evento tiver site' },
  { id: 5, title: 'Necessidades e resumo', subtitle: 'Divulgação, planilhas e envio' },
]

export const INTAKE_FIELDS: IntakeField[] = [
  { id: 'campus', step: 1, label: 'Campus', type: 'select', required: true, section: 'Campus e local', options: CAMPI_FORMULARIO.map((c) => ({ value: c.value, label: c.label })) },
  { id: 'localOficial', step: 1, label: 'Local', type: 'select', required: true, section: 'Campus e local', showIf: { field: 'campus', in: ['São Leopoldo', 'Porto Alegre'] } },
  { id: 'localOutro', step: 1, label: 'Qual local?', type: 'text', required: true, section: 'Campus e local', showIf: { field: 'localOficial', equals: 'outra' } },
  { id: 'tipoFormulario', step: 1, label: 'Tipo de atividade', type: 'select', required: true, section: 'Tipo de atividade', options: opts(TIPOS_FORMULARIO) },
  { id: 'tipoOutro', step: 1, label: 'Qual tipo?', type: 'text', required: true, section: 'Tipo de atividade', showIf: { field: 'tipoFormulario', equals: 'Outros' } },
  { id: 'formato', step: 1, label: 'Formato do evento', type: 'select', required: true, section: 'Campus e local', options: opts(['Presencial', 'Online', 'Híbrido']), help: 'Online dispensa a escolha de sala.' },

  { id: 'solicitanteNome', step: 2, label: 'Nome completo', type: 'text', required: true, section: 'Solicitante' },
  { id: 'telefone', step: 2, label: 'Telefone e/ou ramal', type: 'tel', required: true, section: 'Solicitante' },
  { id: 'solicitanteEmail', step: 2, label: 'E-mail institucional', type: 'email', required: true, section: 'Solicitante', help: 'Usado para acompanhar o protocolo.' },
  { id: 'unidadeResponsavel', step: 2, label: 'Unidade responsável', type: 'select', required: true, section: 'Solicitante', options: UNIDADES_FORMULARIO.map((u) => ({ value: u.value, label: u.label })) },
  { id: 'promocao', step: 2, label: 'Promoção', type: 'select', required: true, section: 'Promoção', options: opts(PROMOCOES) },
  { id: 'nomeUnidadeEscolaCurso', step: 2, label: 'Nome da Unidade, Escola, Curso', type: 'text', required: true, section: 'Promoção', showIf: { field: 'promocao', in: [...PROMOCAO_INTERNA] } },
  { id: 'centroCustosNumeroDescritivo', step: 2, label: 'Número e descritivo do Centro de Custos', type: 'text', required: true, section: 'Centro de Custos', showIf: { field: 'promocao', in: [...PROMOCAO_EXTERNA] } },
  { id: 'instituicaoCoorganizadora', step: 2, label: 'Nome da Instituição coorganizadora', type: 'text', required: true, section: 'Promoção', showIf: { field: 'promocao', in: [...PROMOCAO_EXTERNA] } },
  { id: 'centroCustosAutorizadoPor', step: 2, label: 'Centro de custos autorizado por', type: 'text', required: true, section: 'Centro de Custos', showIf: { field: 'promocao', in: [...PROMOCAO_EXTERNA] } },
  { id: 'envolvimento', step: 2, label: 'Envolvimento com o evento', type: 'select', required: true, section: 'Envolvimento', options: opts(ENVOLVIMENTOS) },
  { id: 'organizadorNome', step: 2, label: 'Nome completo do organizador', type: 'text', section: 'Organizador', showIf: { field: 'envolvimento', equals: 'Estou apenas solicitando a reserva' } },
  { id: 'organizadorTelefone', step: 2, label: 'Telefone e/ou ramal do organizador', type: 'tel', required: true, section: 'Organizador', showIf: { field: 'envolvimento', equals: 'Estou apenas solicitando a reserva' } },
  { id: 'organizadorEmail', step: 2, label: 'E-mail do organizador', type: 'email', required: true, section: 'Organizador', showIf: { field: 'envolvimento', equals: 'Estou apenas solicitando a reserva' } },


  { id: 'teraEnsaio', step: 2, label: 'Terá realização de ensaio?', type: 'simnao', required: true, section: 'Palco', options: simNao, showIf: { field: 'localOficial', in: LOCAIS_PALCO } },
  { id: 'ensaioInicio', step: 2, label: 'Início do ensaio', type: 'time', required: true, section: 'Palco', showIf: [{ field: 'localOficial', in: LOCAIS_PALCO }, { field: 'teraEnsaio', equals: 'Sim' }] },
  { id: 'ensaioFim', step: 2, label: 'Término do ensaio', type: 'time', required: true, section: 'Palco', showIf: [{ field: 'localOficial', in: LOCAIS_PALCO }, { field: 'teraEnsaio', equals: 'Sim' }] },
  { id: 'teraIntervalo', step: 2, label: 'Será realizado intervalo?', type: 'simnao', required: true, section: 'Palco', options: simNao, showIf: { field: 'localOficial', in: LOCAIS_PALCO } },
  { id: 'intervaloInicio', step: 2, label: 'Início do intervalo', type: 'time', required: true, section: 'Palco', showIf: [{ field: 'localOficial', in: LOCAIS_PALCO }, { field: 'teraIntervalo', equals: 'Sim' }] },
  { id: 'intervaloFim', step: 2, label: 'Término do intervalo', type: 'time', required: true, section: 'Palco', showIf: [{ field: 'localOficial', in: LOCAIS_PALCO }, { field: 'teraIntervalo', equals: 'Sim' }] },
  { id: 'pessoasPalco', step: 2, label: 'Previsão de pessoas no palco por sessão', type: 'number', required: true, section: 'Palco', help: 'Limite de 100 pessoas ao mesmo tempo.', showIf: { field: 'localOficial', in: LOCAIS_PALCO } },

  { id: 'layoutSala', step: 2, label: 'Layout da sala', type: 'text', required: true, section: '8º andar', help: 'Formato auditório padrão. Mudança na montagem a partir das 08h.', showIf: { field: 'localOficial', equals: LOCAL_OITAVO_ANDAR } },
  { id: 'abrirDivisorias', step: 2, label: 'Necessária abertura de divisórias entre os 4 módulos (até 40 pessoas cada)?', type: 'simnao', required: true, section: '8º andar', options: simNao, showIf: { field: 'localOficial', equals: LOCAL_OITAVO_ANDAR } },
  { id: 'modulosDivisorias', step: 2, label: 'Entre quais módulos?', type: 'multiselect', required: true, section: '8º andar', options: opts(MODULOS_8_ANDAR), showIf: [{ field: 'localOficial', equals: LOCAL_OITAVO_ANDAR }, { field: 'abrirDivisorias', equals: 'Sim' }] },
  { id: 'precisaProjecao', step: 2, label: 'Precisa de equipamento de projeção?', type: 'simnao', required: true, section: '8º andar', options: simNao, showIf: { field: 'localOficial', equals: LOCAL_OITAVO_ANDAR } },
  { id: 'modulosProjecao', step: 2, label: 'Em quais módulos?', type: 'multiselect', required: true, section: '8º andar', options: opts(MODULOS_8_ANDAR), showIf: [{ field: 'localOficial', equals: LOCAL_OITAVO_ANDAR }, { field: 'precisaProjecao', equals: 'Sim' }] },

  { id: 'equipamentoExterno', step: 2, label: 'Será utilizado algum equipamento externo?', type: 'simnao', required: true, section: 'Equipamentos', options: simNao, showIf: { field: 'campus', in: ['São Leopoldo', 'Porto Alegre'] } },
  { id: 'equipamentosExternosQuais', step: 2, label: 'Quais equipamentos externos?', type: 'textarea', required: true, section: 'Equipamentos', showIf: [{ field: 'campus', in: ['São Leopoldo', 'Porto Alegre'] }, { field: 'equipamentoExterno', equals: 'Sim' }] },
  { id: 'equipamentosEletricos220', step: 2, label: 'Haverá equipamentos elétricos instalados no local (voltagem 220v)?', type: 'simnao', required: true, section: 'Equipamentos', options: simNao, showIf: { field: 'campus', in: ['São Leopoldo', 'Porto Alegre'] } },
  { id: 'equipamentosEletricosQuais', step: 2, label: 'Quais equipamentos (especificar carga elétrica)', type: 'textarea', required: true, section: 'Equipamentos', showIf: [{ field: 'campus', in: ['São Leopoldo', 'Porto Alegre'] }, { field: 'equipamentosEletricos220', equals: 'Sim' }] },

  { id: 'nomeEvento', step: 3, label: 'Nome do evento', type: 'text', required: true, section: 'Evento' },
  { id: 'data', step: 3, label: 'Data', type: 'date', required: true, section: 'Evento' },
  { id: 'horaInicio', step: 3, label: 'Horário de início', type: 'time', required: true, section: 'Evento' },
  { id: 'horaFim', step: 3, label: 'Horário de término', type: 'time', required: true, section: 'Evento' },
  { id: 'aberturaSala', step: 3, label: 'Horário de abertura da sala', type: 'time', required: true, section: 'Evento' },
  { id: 'maisDatasHorarios', step: 3, label: 'Mais datas e horários', type: 'textarea', section: 'Evento', placeholder: 'DD/MM/AA - 00:00 / 00:00', help: 'Opcional. Uma linha por data, no formato DD/MM/AA - 00:00 / 00:00.' },
  { id: 'precisaMontagem', step: 3, label: 'Possui necessidade de montagem?', type: 'simnao', required: true, section: 'Montagem', options: simNao },
  { id: 'dataMontagem', step: 3, label: 'Data da montagem', type: 'date', required: true, section: 'Montagem', showIf: { field: 'precisaMontagem', equals: 'Sim' } },
  { id: 'horaMontagem', step: 3, label: 'Horário da montagem', type: 'time', required: true, section: 'Montagem', showIf: { field: 'precisaMontagem', equals: 'Sim' } },
  { id: 'dataDesmontagem', step: 3, label: 'Data da desmontagem', type: 'date', required: true, section: 'Montagem', showIf: { field: 'precisaMontagem', equals: 'Sim' } },
  { id: 'horaDesmontagem', step: 3, label: 'Horário da desmontagem', type: 'time', required: true, section: 'Montagem', showIf: { field: 'precisaMontagem', equals: 'Sim' } },
  { id: 'descricao', step: 3, label: 'Breve descrição do evento/atividade', type: 'textarea', required: true, section: 'Evento' },
  { id: 'publicoEstimado', step: 3, label: 'Expectativa total de participantes (internos e externos)', type: 'number', required: true, section: 'Público' },
  { id: 'participantesExternos', step: 3, label: 'Número previsto de participantes externos', type: 'number', required: true, section: 'Público', help: AVISO_LISTA_CPF },
  { id: 'transmissaoVia', step: 3, label: 'Transmissão via', type: 'select', required: true, section: 'Transmissão', options: [{ value: 'Microsoft Teams', label: 'Microsoft Teams' }, { value: 'YouTube', label: 'YouTube' }], showIf: { field: 'formato', equals: 'Híbrido' } },
  { id: 'youtubeCanalUrl', step: 3, label: 'Informe o canal/URL do YouTube', type: 'text', required: true, section: 'Transmissão', showIf: [{ field: 'formato', equals: 'Híbrido' }, { field: 'transmissaoVia', equals: 'YouTube' }] },
  { id: 'avisoYoutube', step: 3, label: AVISO_YOUTUBE, type: 'aviso', section: 'Transmissão', showIf: [{ field: 'formato', equals: 'Híbrido' }, { field: 'transmissaoVia', equals: 'YouTube' }] },
  { id: 'eventoInscricoes', step: 3, label: 'Evento com inscrições?', type: 'simnao', required: true, section: 'Acesso', options: simNao },
  { id: 'controleAcesso', step: 3, label: 'Controle de acesso dos participantes', type: 'select', required: true, section: 'Acesso', options: opts(CONTROLES_ACESSO) },
  { id: 'coffee', step: 3, label: 'Coffee break / coquetel?', type: 'simnao', required: true, section: 'Acesso', options: simNao },
  { id: 'coffeeHorario', step: 3, label: 'Horário do coffee break/coquetel', type: 'time', required: true, section: 'Acesso', showIf: { field: 'coffee', equals: 'Sim' } },
  { id: 'fornecedores', step: 3, label: 'Fornecedores e parceiros que acessarão o espaço', type: 'fornecedores', section: 'Fornecedores', help: 'Opcional. Empresa, funcionários, RG, modelo/placa e horário previsto de chegada.' },
  { id: 'criarSite', step: 3, label: 'Deseja criar o site para inscrição e divulgação do evento?', type: 'simnao', required: true, section: 'Site', options: simNao, help: 'Apenas para eventos organizados pela Unisinos.', showIf: { field: 'promocao', in: [...PROMOCAO_INTERNA] } },

  { id: 'siteCobranca', step: 4, label: 'Inscrição gratuita ou paga', type: 'select', required: true, section: 'Site do evento', options: opts(['Gratuito', 'Pago']) },
  { id: 'valorLotes', step: 4, label: 'Valor por categoria/lotes', type: 'textarea', required: true, section: 'Site do evento', showIf: { field: 'siteCobranca', equals: 'Pago' } },
  { id: 'centroCustoReceita', step: 4, label: 'Centro de custos que deve entrar a receita da inscrição', type: 'text', required: true, section: 'Site do evento', showIf: { field: 'siteCobranca', equals: 'Pago' } },
  { id: 'ambito', step: 4, label: 'Âmbito', type: 'select', required: true, section: 'Site do evento', options: opts(['Local', 'Regional', 'Nacional', 'Internacional']) },
  { id: 'apoio', step: 4, label: 'Apoio', type: 'text', required: true, section: 'Site do evento', help: 'Nome completo, sem abreviação. Envie o logo depois, com a produção.' },
  { id: 'escolas', step: 4, label: 'Escolas', type: 'multiselect', required: true, section: 'Site do evento', options: opts(ESCOLAS_SITE) },
  { id: 'apresentacaoEvento', step: 4, label: 'Apresentação do evento', type: 'textarea', required: true, section: 'Site do evento', maxLines: 6, help: 'Máximo de 6 linhas. Texto de divulgação.' },
  { id: 'objetivoEvento', step: 4, label: 'Objetivo', type: 'textarea', required: true, section: 'Site do evento', maxLines: 6, help: 'Máximo de 6 linhas.' },
  { id: 'publicoAlvo', step: 4, label: 'Público-alvo', type: 'text', required: true, section: 'Site do evento' },
  { id: 'programacaoLinhas', step: 4, label: 'Programação detalhada', type: 'programacao', required: true, section: 'Programação', help: 'Preencha as linhas aqui. O arquivo projetos-programacao.xlsx sai no modelo oficial.' },
  { id: 'emissaoCertificado', step: 4, label: 'Emissão de certificado', type: 'select', required: true, section: 'Certificação', options: opts(['Certificado Online para todos os públicos', 'Certificado Online apenas para corpo docente']) },
  { id: 'controlePresenca', step: 4, label: 'Controle de presença presencial', type: 'select', required: true, section: 'Certificação', options: opts([CONTROLE_MONITOR, CONTROLE_RECEPCIONISTA, CONTROLE_ONLINE]) },
  { id: 'monitor1Nome', step: 4, label: 'Monitor 1 — nome completo', type: 'text', required: true, section: 'Monitores', showIf: { field: 'controlePresenca', equals: CONTROLE_MONITOR } },
  { id: 'monitor1Email', step: 4, label: 'Monitor 1 — e-mail', type: 'email', required: true, section: 'Monitores', showIf: { field: 'controlePresenca', equals: CONTROLE_MONITOR } },
  { id: 'monitor2Nome', step: 4, label: 'Monitor 2 — nome completo', type: 'text', required: true, section: 'Monitores', showIf: { field: 'controlePresenca', equals: CONTROLE_MONITOR } },
  { id: 'monitor2Email', step: 4, label: 'Monitor 2 — e-mail', type: 'email', required: true, section: 'Monitores', showIf: { field: 'controlePresenca', equals: CONTROLE_MONITOR } },
  { id: 'corpoDocenteLinhas', step: 4, label: 'Corpo docente para certificação', type: 'corpoDocente', section: 'Certificação', help: 'Opcional. Limite de carga: 100% + 60%. O arquivo projetos-corpo-docente-para-certificacao.xlsx sai no modelo oficial.' },
  { id: 'possuiSubmissao', step: 4, label: 'Possui submissão/apresentação de trabalho?', type: 'simnao', required: true, section: 'Submissão', options: simNao, help: AVISO_EVEN3 },
  { id: 'regulamentoAnexos', step: 4, label: 'Regulamento/edital', type: 'arquivos', section: 'Submissão de trabalho', help: 'Até 3 PDFs. Os nomes dos arquivos ficam registrados no pedido.', showIf: { field: 'possuiSubmissao', equals: 'Sim' } },
  { id: 'prazoSubmissao', step: 4, label: 'Prazo final de submissão', type: 'date', required: true, section: 'Submissão de trabalho', showIf: { field: 'possuiSubmissao', equals: 'Sim' } },
  { id: 'dataInicioAvaliacao', step: 4, label: 'Data inicial da avaliação', type: 'date', required: true, section: 'Submissão de trabalho', showIf: { field: 'possuiSubmissao', equals: 'Sim' } },
  { id: 'dataDivulgacaoAprovados', step: 4, label: 'Data de divulgação dos aprovados', type: 'date', required: true, section: 'Submissão de trabalho', showIf: { field: 'possuiSubmissao', equals: 'Sim' } },
  { id: 'dataDivulgacaoDivisoes', step: 4, label: 'Data de divulgação das divisões de apresentações', type: 'date', required: true, section: 'Submissão de trabalho', showIf: { field: 'possuiSubmissao', equals: 'Sim' } },
  { id: 'cartaOrientador', step: 4, label: 'Precisa apresentar carta de orientador?', type: 'simnao', required: true, section: 'Submissão de trabalho', options: simNao, showIf: { field: 'possuiSubmissao', equals: 'Sim' } },

  { id: 'necessidadeOrcamento', step: 5, label: 'Necessidade de orçamentação/contratação?', type: 'simnao', required: true, section: 'Finais', options: simNao },
  { id: 'descricaoOrcamento', step: 5, label: 'Descreva sua necessidade', type: 'textarea', required: true, section: 'Finais', showIf: { field: 'necessidadeOrcamento', equals: 'Sim' } },
  { id: 'pecasDivulgacao', step: 5, label: 'Peças para divulgação do evento', type: 'textarea', required: true, section: 'Finais', help: 'Solicite as peças em ' },
  { id: 'linkDivulgacao', step: 5, label: LINK_DIVULGACAO, type: 'link', href: LINK_DIVULGACAO, section: 'Finais' },
  { id: 'centroCusto', step: 5, label: 'Centro de Custo (CC)', type: 'text', required: true, section: 'Custos', showIf: [{ field: 'tipoAprovacao', equals: 'solicitante' }, { field: 'promocao', in: [...PROMOCAO_INTERNA] }], help: 'Você deve saber qual CC será utilizado.' },
  { id: 'aprovadorCustoNome', step: 5, label: 'Quem está aprovando esse custo (nome)', type: 'text', required: true, section: 'Custos', showIf: [{ field: 'tipoAprovacao', equals: 'solicitante' }, { field: 'promocao', in: [...PROMOCAO_INTERNA] }] },
  { id: 'aprovadorCustoSetor', step: 5, label: 'Setor de quem aprova o custo', type: 'text', required: true, section: 'Custos', showIf: [{ field: 'tipoAprovacao', equals: 'solicitante' }, { field: 'promocao', in: [...PROMOCAO_INTERNA] }] },
  { id: 'aprovadorCustoEmail', step: 5, label: 'E-mail de quem aprova o custo', type: 'email', required: true, section: 'Custos', showIf: [{ field: 'tipoAprovacao', equals: 'solicitante' }, { field: 'promocao', in: [...PROMOCAO_INTERNA] }] },
  { id: 'avisoGestao', step: 5, label: 'Este tipo segue para aprovação da Gestão Acadêmica. O Centro de Custo é registrado na aprovação.', type: 'aviso', section: 'Custos', showIf: { field: 'tipoAprovacao', equals: 'gestao_academica' } },
  { id: 'enviarEmailConfirmacao', step: 5, label: 'Enviar-me e-mail de confirmação', type: 'checkbox', section: 'Envio' },
  { id: 'confirmacaoEnvio', step: 5, label: 'Confirmo que as informações estão corretas', type: 'checkbox', required: true, section: 'Envio' },
]

function regraAtende(rule: ShowIf, answers: IntakeAnswers): boolean {
  const value = answers[rule.field]
  if (rule.truthy) return Boolean(value) && value !== 'Não'
  if (rule.in) return rule.in.includes(value as string)
  if (rule.notIn) return !rule.notIn.includes(value as string)
  if (rule.notEquals !== undefined) return value !== rule.notEquals
  if (rule.equals !== undefined) return value === rule.equals
  return true
}

export function siteDoEventoAtivo(answers: IntakeAnswers): boolean {
  return answers.criarSite === 'Sim' && PROMOCAO_INTERNA.includes(String(answers.promocao ?? ''))
}

export function fieldVisible(field: IntakeField, answers: IntakeAnswers): boolean {
  if (field.step === 4 && !siteDoEventoAtivo(answers)) return false
  const unidade = String(answers.unidadeResponsavel ?? '')
  if (field.id === 'centroCustosNumeroDescritivo' || field.id === 'centroCustosAutorizadoPor') {
    if (unidadeAcademica(unidade)) return false
    if (exigeCcDiretoNasRespostas(answers)) return true
  }
  if ((field.id === 'centroCusto' || field.id.startsWith('aprovadorCusto') || field.id === 'avisoGestao') && unidadeAcademica(unidade)) {
    return field.id === 'avisoGestao'
  }
  if (field.id === 'avisoGestao' && unidadeAcademica(unidade)) return true
  if (!field.showIf) return true
  const rules = Array.isArray(field.showIf) ? field.showIf : [field.showIf]
  return rules.every((rule) => regraAtende(rule, answers))
}

export function etapasVisiveis(answers: IntakeAnswers): Array<1 | 2 | 3 | 4 | 5> {
  const etapas: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3]
  if (siteDoEventoAtivo(answers)) etapas.push(4)
  etapas.push(5)
  return etapas
}

export function camposVisiveis(answers: IntakeAnswers, step?: 1 | 2 | 3 | 4 | 5): IntakeField[] {
  return INTAKE_FIELDS.filter((field) => (step ? field.step === step : true) && fieldVisible(field, answers))
}

export const DRAFT_KEY = 'cordeventos-v2-intake-draft-v3'
