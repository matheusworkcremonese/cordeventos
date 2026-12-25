export type Papel =
  | 'coordenador'
  | 'produtor'
  | 'responsavel_escala'
  | 'gestao_academica'
  | 'tecnico'
  | 'solicitante'

export type StatusAcesso = 'ativo' | 'ferias' | 'desligado'
export type OrigemPedido = 'interno' | 'externo' | 'direto'
export type PortaEntrada = 'equipe' | 'externo' | 'setor'

export interface AcessoAntesFerias {
  guiasLiberadas: GuiaApp[]
  podeDefinirProdutor: boolean
  podeGerirEscala: boolean
  podeTriar: boolean
  gerenciaAcessos: boolean
  podeCriar: boolean
  podeEditar: boolean
  podeVerBh?: boolean
  organizaEscala?: boolean
  designadoFormaturas?: boolean
  designadoGrandesEventos?: boolean
}

export type GuiaApp = 'solicitar' | 'fila' | 'agenda' | 'escala' | 'locais' | 'formaturas' | 'grandes' | 'relatorios' | 'cadastros'

export const GUIAS_APP: { id: GuiaApp; label: string; rota: string }[] = [
  { id: 'solicitar', label: 'Solicitar', rota: '/solicitar' },
  { id: 'fila', label: 'Fila / Fluxo', rota: '/fila' },
  { id: 'agenda', label: 'Agenda', rota: '/agenda' },
  { id: 'escala', label: 'Escala', rota: '/escala' },
  { id: 'locais', label: 'Locais / Técnica', rota: '/locais' },
  { id: 'formaturas', label: 'Formaturas', rota: '/formaturas' },
  { id: 'grandes', label: 'Grandes Eventos', rota: '/grandes-eventos' },
  { id: 'relatorios', label: 'Relatórios', rota: '/relatorios' },
  { id: 'cadastros', label: 'Gestão / Acessos', rota: '/cadastros' },
]

export type StatusFluxo =
  | 'solicitado'
  | 'em_triagem'
  | 'aguardando_gestao_academica'
  | 'aguardando_produtor'
  | 'produtor_definido'
  | 'confirmado'
  | 'concluido'
  | 'devolvido'
  | 'adiado'
  | 'transferido'
  | 'cancelado'

export type AprovacaoTipo = 'gestao_academica' | 'solicitante'
export type NivelAtencao = 'normal' | 'moderada' | 'alta'
export type Campus = 'SL' | 'POA' | 'Online' | 'Fora da sede' | 'Ambos'
export type Formato = 'Presencial' | 'Online' | 'Híbrido'
export type TipoDiaEscala =
  | 'turno'
  | 'folga'
  | 'ferias'
  | 'folga_obrigatoria'
  | 'banco_horas'
  | 'atestado'
  | 'licenca'

export type CodigoEscala =
  | 'trabalho'
  | 'folga'
  | 'folga_normal'
  | 'folga_obrigatoria'
  | 'compensacao'
  | 'ferias'
  | 'licenca'
  | 'licenca_maternidade'
  | 'atestado'
  | 'feriado'
  | 'recesso'
  | 'confraternizacao'

export type JornadaPadrao = '8h' | '6h'
export type StatusDiaEscala = 'trabalho' | 'folga' | 'compensacao' | 'ausencia'
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type TurnoEscala = 'M/T' | 'T/N'
export type TurnoAula = 'manha' | 'tarde' | 'noite'
export type AbrangenciaFeriado = 'todos' | 'SL' | 'POA'
export type TipoSubatividade = 'montagem' | 'desmontagem' | 'ensaio'

export interface HorarioDiaSemana {
  trabalha: boolean
  entrada: string
  saida: string
}

export interface HorarioPadrao {
  jornada: JornadaPadrao
  cargaDiariaMin: number
  intervaloMin: number
  bancoHorasInicialMin: number
  dias: Record<DiaSemana, HorarioDiaSemana>
}

export interface TipoEvento {
  id: string
  nome: string
  aprovacao: AprovacaoTipo
  nivelAtencaoPadrao: NivelAtencao
  janelaAntesPadrao: number
  janelaDepoisPadrao: number
}

export interface Local {
  id: string
  nome: string
  campus: Campus
  capacidade: number
  ativo: boolean
  ignoraConflito: boolean
  descricao?: string
  fotoUrl?: string
  recursos?: string
}

export interface Curso {
  id: string
  nome: string
}

export interface Feriado {
  data: string
  nome: string
  abrangencia: AbrangenciaFeriado | string
}

export interface DiaAula {
  dia: DiaSemana
  turno: TurnoAula
}

export interface SubatividadeEvento {
  id: string
  tipo: TipoSubatividade
  data: string
  horaInicio?: string
  horaFim?: string
  localNome?: string
  observacao?: string
}

export interface DiaEvento {
  id: string
  data: string
  horaInicio: string
  horaFim: string
  observacao?: string
}

export interface Pessoa {
  id: string
  nome: string
  apelido: string
  email: string
  papel: Papel
  perfilPlanner: string
  campus: Campus
  ativo: boolean
  podeCriar: boolean
  podeEditar: boolean
  podeDefinirProdutor: boolean
  podeGerirEscala: boolean
  horarioPadrao: HorarioPadrao
  guiasLiberadas: GuiaApp[]
  gerenciaAcessos: boolean
  podeTriar: boolean
  observacaoFuncional?: string
  diasAula?: DiaAula[]
  bhLiberadoSabado?: boolean
  statusAcesso?: StatusAcesso
  feriasInicio?: string
  feriasFim?: string
  delegadoParaId?: string
  acessoAntesFerias?: AcessoAntesFerias
  podeVerBh?: boolean
  organizaEscala?: boolean
  designadoFormaturas?: boolean
  designadoGrandesEventos?: boolean
  sexo?: 'M' | 'F'
  minDomingosFolgaMes?: number
}

export interface HistoricoItem {
  id: string
  quando: string
  quemId: string
  quemNome: string
  acao: string
  detalhe: string
}

export interface LinhaProgramacao {
  nome: string
  data: string
  inicio: string
  fim: string
  local: string
  palestrante: string
  mediador: string
}

export interface LinhaCorpoDocente {
  ra: string
  nome: string
  email: string
  tipoParticipacao: string
  cargaHoraria: string
}

export interface LinhaFornecedor {
  empresa: string
  funcionarios: string
  cpfCnpj: string
  horarioChegada: string
}

export type IntakeValue = string | number | boolean | string[] | LinhaProgramacao[] | LinhaCorpoDocente[] | LinhaFornecedor[]

export interface IntakeAnswers {
  [key: string]: IntakeValue | undefined
}

export interface Solicitacao {
  id: string
  protocolo: string
  status: StatusFluxo
  tipo: string
  nomeEvento: string
  campus: Campus
  data: string
  horaInicio: string
  horaFim: string
  diasExtras?: DiaEvento[]
  montagemInicio?: string
  desmontagem?: string
  localId: string
  localNome: string
  publicoEstimado: number
  formato: Formato
  solicitanteId: string
  solicitanteNome: string
  solicitanteEmail: string
  unidade: string
  cursoArea: string
  centroCusto?: string
  aprovadorCustoNome?: string
  aprovadorCustoSetor?: string
  aprovadorCustoEmail?: string
  nivelAtencao: NivelAtencao
  janelaAntes: number
  janelaDepois: number
  produtorResponsavelId?: string
  tecnicoResponsavelId?: string
  equipeExecucaoIds: string[]
  motivoDevolucao?: string
  respostas: IntakeAnswers
  criadoEm: string
  atualizadoEm: string
  historico: HistoricoItem[]
  precisaLimpeza?: boolean
  limpezaSolicitada?: boolean
  limpezaSolicitadaEm?: string
  limpezaObs?: string
  precisaMobiliario?: boolean
  mobiliarioSolicitado?: boolean
  mobiliarioSolicitadoEm?: string
  mobiliarioObs?: string
  triagemDataLocalOk?: boolean
  triagemCustosOk?: boolean
  triagemEmailsObs?: string
  ehFormatura?: boolean
  temInscricao?: boolean
  controleNumero?: string
  reservaId?: string
  reservaTramitacaoId?: string
  nivelAcompanhamento?: string
  aberturaPortas?: string
  horarioObservacao?: string
  subatividades?: SubatividadeEvento[]
  checklistInscricao?: Record<string, boolean>
  checklistFormatura?: Record<string, boolean>
  promocao?: string
  unidadeResponsavel?: string
  participantesInternos?: number
  participantesExternos?: number
  criarSite?: boolean
  programacaoEvento?: LinhaProgramacao[]
  corpoDocente?: LinhaCorpoDocente[]
  fornecedores?: LinhaFornecedor[]
  formularioOficial?: IntakeAnswers
  origem?: OrigemPedido
  grandeEvento?: boolean
}

export type AbaLocalTecnica = 'rider' | 'estoque' | 'manutencao' | 'mobiliario' | 'relatorios'
export type StatusFormando = 'Presente' | 'Cancelado' | 'Pendente'

export interface ItemEstoqueLocal {
  id: string
  nome: string
  quantidade: number
  tipo: 'fixo' | 'insumo'
}

export interface ChamadoLocal {
  id: string
  titulo: string
  tipo: 'chamado' | 'preventiva'
  status: string
  data: string
}

export interface LayoutMobiliario {
  id: string
  nome: string
  mesas: number
  cadeiras: number
  onet: string
  observacao: string
}

export interface RelatorioLocal {
  id: string
  data: string
  tipo: 'uso' | 'ocorrencia'
  texto: string
}

export const CATEGORIAS_RIDER = [
  'Sonorização (PA, mesas, microfones)',
  'Iluminação',
  'Projeção / Vídeo e Telas',
  'Palco e Energia',
  'Rede, Transmissão e Streaming',
  'Acessórios e Cabos',
] as const

export type CategoriaRider = (typeof CATEGORIAS_RIDER)[number]

export const VOLTAGENS_RIDER = ['110V', '220V', 'Bivolt', 'N/A'] as const
export type VoltagemRider = (typeof VOLTAGENS_RIDER)[number]

export interface ItemRiderLocal {
  id: string
  categoria: CategoriaRider
  equipamento: string
  quantidade: number
  especificacao: string
  observacao: string
  voltagem?: VoltagemRider
}

export interface FichaLocal {
  localId: string
  fotoUrl?: string
  descricao?: string
  rider: string
  riderItens?: ItemRiderLocal[]
  estoque: ItemEstoqueLocal[]
  manutencao: ChamadoLocal[]
  mobiliario: LayoutMobiliario[]
  relatorios: RelatorioLocal[]
}

export type OrdenacaoFormandos = 'nome' | 'turma' | 'turma_nome'

export interface FormandoFormatura {
  id: string
  nome: string
  turma: string
  musica: string
  status: StatusFormando
}

export interface ControleFormatura {
  solicitacaoId: string
  musicas: { entrada: string; juramento: string; colacao: string; saida: string; responsavelEdicao: string }
  cerimonial: { roteiro: string; mestreCerimonias: string; mesaAutoridades: string }
  entrada: { ordemChamada: string; protocolo: string }
  homenagem: { homenageados: string; placas: string; falas: string }
  formandos: FormandoFormatura[]
}

export interface OrcamentoGrandeEvento {
  id: string
  item: string
  fornecedor: string
  valor: number
  status: string
}

export interface RmGrandeEvento {
  id: string
  numeroRm: string
  fornecedor: string
  status: string
}

export interface EmailGrandeEvento {
  id: string
  quando: string
  de: string
  para: string
  assunto: string
  status: string
  aprovador: string
}

export interface ControleGrandeEvento {
  solicitacaoId: string
  orcamentos: OrcamentoGrandeEvento[]
  rms: RmGrandeEvento[]
  emails: EmailGrandeEvento[]
}

export interface ModeloInformativo {
  id: string
  nome: string
  assunto: string
  corpo: string
}

export interface EscalaDia {
  id: string
  pessoaId: string
  data: string
  tipo: TipoDiaEscala
  status?: StatusDiaEscala
  codigo?: CodigoEscala
  turno?: TurnoEscala
  turnoInicio?: string
  turnoFim?: string
  entrada1?: string
  saida1?: string
  entrada2?: string
  saida2?: string
  intervaloMin?: number
  intervaloManual?: boolean
  eventoIds?: string[]
  localNome?: string
  reservaIds?: string[]
  abrirLocal?: boolean
  horarioDiferenciado?: boolean
  freelancer?: boolean
  bhLiberadoMin?: number
  campus?: Campus
}

export interface AppState {
  pessoas: Pessoa[]
  solicitacoes: Solicitacao[]
  escala: EscalaDia[]
  sessaoId: string
  bufferMontagemMin: number
  bufferDesmontagemMin: number
  modelosInformativo: ModeloInformativo[]
  dataFechamentoBanco: string
  diasBloqueadosBanco: string[]
  portaEntrada?: PortaEntrada
  fichasLocal: FichaLocal[]
  formaturas: ControleFormatura[]
  grandesEventos: ControleGrandeEvento[]
  locaisRemovidos?: string[]
  duplicidadesIgnoradas?: string[]
}

export const STATUS_LABEL: Record<StatusFluxo, string> = {
  solicitado: 'Solicitado',
  em_triagem: 'Em Triagem',
  aguardando_gestao_academica: 'Aguardando Gestão Acadêmica',
  aguardando_produtor: 'Aguardando Produtor(a)',
  produtor_definido: 'Produtor Definido',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  devolvido: 'Devolvido ao Solicitante',
  adiado: 'Adiado',
  transferido: 'Transferido',
  cancelado: 'Cancelado',
}

export const CODIGO_ESCALA_LABEL: Record<CodigoEscala, string> = {
  trabalho: 'Trabalho',
  folga: 'Folga',
  folga_normal: 'Folga normal',
  folga_obrigatoria: 'Folga obrigatória',
  compensacao: 'Compensação (BH)',
  ferias: 'Férias',
  licenca: 'Licença',
  licenca_maternidade: 'Licença Maternidade',
  atestado: 'Atestado',
  feriado: 'Feriado',
  recesso: 'Recesso',
  confraternizacao: 'Confraternização',
}

export const ACOMPANHAMENTO_OFICIAL = [
  'Técnico e Produtora',
  'Sem acompanhamento',
  'Apenas no início',
  'Produtora no início',
  'Apenas Técnico',
  'Apenas produtora',
  'Apoio posto',
  'Técnico no início',
  'Apoio equipe web',
  'Equipe Labtics',
  'Laboratorista',
] as const

export const UNIDADES_OFICIAIS = [
  'DAPF', 'DEC', 'DGRAD', 'DPPGI', 'DMR', 'LOCAÇÃO', 'REITORIA', 'REITORIA/DRM', 'UNITEC',
] as const

export const PAPEL_LABEL: Record<Papel, string> = {
  coordenador: 'Coordenador/Gestor',
  produtor: 'Produtor(a)',
  responsavel_escala: 'Responsável pela Escala',
  gestao_academica: 'Gestão Acadêmica',
  tecnico: 'Técnico',
  solicitante: 'Solicitante',
}

export const ATENCAO_LABEL: Record<NivelAtencao, string> = {
  normal: 'Normal',
  moderada: 'Moderada',
  alta: 'Alta — Formatura / Grande Porte',
}
