import { equipeCatalogo, localPorNome, locais } from './catalogs'
import { fichaLocalPadrao, locaisParaEquipe } from './locaisInfo'
import { completarAcesso } from '../lib/acesso'
import { addDays, startOfWeekMonday } from '../lib/dates'
import { MODELOS_PADRAO } from '../lib/informativos'
import { aplicarDiasUteis, horarioPadraoBase, tipoFromStatus } from '../lib/jornada'
import { defaultsAtencao } from '../lib/workflow'
import type { AppState, DiaSemana, EscalaDia, HistoricoItem, HorarioPadrao, Pessoa, Solicitacao, StatusDiaEscala, StatusFluxo } from '../types'

function hist(acao: string, detalhe: string, quem = 'Sistema'): HistoricoItem {
  return {
    id: crypto.randomUUID(),
    quando: '2026-12-20T10:00:00',
    quemId: 'eq-adriano',
    quemNome: quem,
    acao,
    detalhe,
  }
}

function loc(nome: string) {
  const found = localPorNome(nome)
  return { localId: found?.id ?? 'loc-001', localNome: found?.nome ?? nome }
}

function pessoaId(apelido: string) {
  return equipeCatalogo.find((p) => p.apelido === apelido)?.id ?? 'eq-adriano'
}

function base(partial: Partial<Solicitacao> & Pick<Solicitacao, 'id' | 'protocolo' | 'status' | 'tipo' | 'nomeEvento' | 'data' | 'campus'>): Solicitacao {
  const att = defaultsAtencao(partial.tipo, Boolean(partial.ehFormatura))
  const local = partial.localNome ? loc(partial.localNome) : loc('Auditório Biblioteca')
  return {
    horaInicio: '19:00',
    horaFim: '21:00',
    publicoEstimado: 80,
    formato: 'Presencial',
    solicitanteId: 'eq-sol',
    solicitanteNome: 'Ana Souza (solicitante demo)',
    solicitanteEmail: 'ana.souza@edu.unisinos.br',
    unidade: 'DGRAD',
    cursoArea: 'Administração',
    nivelAtencao: att.nivelAtencaoPadrao,
    janelaAntes: att.janelaAntesPadrao,
    janelaDepois: att.janelaDepoisPadrao,
    equipeExecucaoIds: [],
    precisaLimpeza: false,
    limpezaSolicitada: false,
    precisaMobiliario: false,
    mobiliarioSolicitado: false,
    respostas: {},
    criadoEm: '2026-12-10T09:00:00',
    atualizadoEm: '2026-12-18T09:00:00',
    historico: [hist('Criação', 'Registro de demonstração 2027')],
    ...local,
    ...partial,
  }
}

export function criarEstadoDemo(): AppState {
  const solicitacoes: Solicitacao[] = [
    base({
      id: 'sol-01', protocolo: 'CE-2027-0001', status: 'solicitado', tipo: 'Institucional',
      nomeEvento: 'Encontro de Gestores Unisinos', data: '2027-04-08', campus: 'SL',
      localNome: 'Auditório Maurício Berni', publicoEstimado: 90, horaInicio: '09:00', horaFim: '12:00',
      centroCusto: 'CC-REIT-110', aprovadorCustoNome: 'Marina Lopes', aprovadorCustoSetor: 'Reitoria',
      aprovadorCustoEmail: 'marina.lopes@unisinos.br', unidade: 'REITORIA',
      controleNumero: '292', reservaId: '1270', reservaTramitacaoId: pessoaId('Jonas'),
    }),
    base({
      id: 'sol-02', protocolo: 'CE-2027-0002', status: 'em_triagem', tipo: 'Acadêmico',
      nomeEvento: 'Seminário da Escola de Direito', data: '2027-04-14', campus: 'SL',
      localNome: 'Auditório Biblioteca', publicoEstimado: 90, cursoArea: 'Direito',
      temInscricao: true, controleNumero: '301', reservaId: '1288',
    }),
    base({
      id: 'sol-03', protocolo: 'CE-2027-0003', status: 'aguardando_gestao_academica', tipo: 'Acadêmico',
      nomeEvento: 'Semana Acadêmica de Engenharia', data: '2027-05-06', campus: 'SL',
      localNome: 'Auditório Unitec', publicoEstimado: 140, cursoArea: 'Engenharia Civil',
      horaInicio: '08:30', horaFim: '17:30', montagemInicio: '07:30', desmontagem: '18:30',
      temInscricao: true,
    }),
    base({
      id: 'sol-04', protocolo: 'CE-2027-0004', status: 'aguardando_produtor', tipo: 'Institucional',
      nomeEvento: 'Aula Magna 2027/1', data: '2027-03-22', campus: 'POA',
      localNome: 'Teatro Unisinos', publicoEstimado: 350, horaInicio: '19:30', horaFim: '22:00',
      centroCusto: 'CC-DGRAD-204', aprovadorCustoNome: 'Paulo Mendes', aprovadorCustoSetor: 'DGRAD',
      aprovadorCustoEmail: 'paulo.mendes@unisinos.br', unidade: 'DGRAD',
      grandeEvento: true, nivelAtencao: 'alta',
      precisaLimpeza: true, limpezaSolicitada: false, limpezaObs: 'Limpeza do teatro após a Aula Magna',
    }),
    base({
      id: 'sol-05', protocolo: 'CE-2027-0005', status: 'produtor_definido', tipo: 'Cedência',
      nomeEvento: 'Espetáculo de Dança — temporada 2027', data: '2027-03-12', campus: 'POA',
      localNome: 'Teatro Unisinos', publicoEstimado: 380, horaInicio: '20:00', horaFim: '22:30',
      montagemInicio: '08:00', desmontagem: '23:31', unidade: 'LOCAÇÃO', cursoArea: 'Locação',
      centroCusto: 'CC-LOC-010', aprovadorCustoNome: 'Locação Unisinos', aprovadorCustoSetor: 'Locação',
      aprovadorCustoEmail: 'locacao@unisinos.br',
      produtorResponsavelId: pessoaId('Produtora POA 1'), tecnicoResponsavelId: pessoaId('Arthur'),
      nivelAcompanhamento: 'Técnico e Produtora',
      grandeEvento: true, nivelAtencao: 'alta',
      precisaMobiliario: true, mobiliarioSolicitado: false, mobiliarioObs: 'Praticáveis e cadeiras da temporada',
    }),
    base({
      id: 'sol-06', protocolo: 'CE-2027-0006', status: 'confirmado', tipo: 'Acadêmico',
      nomeEvento: 'Palestra Magna — Exemplo Planner', data: '2027-03-15', campus: 'SL',
      localNome: 'Auditório Biblioteca', publicoEstimado: 110, horaInicio: '19:30', horaFim: '22:00',
      formato: 'Híbrido', produtorResponsavelId: pessoaId('Kelly'), tecnicoResponsavelId: pessoaId('Matheus'),
      equipeExecucaoIds: [pessoaId('Kelly'), pessoaId('Matheus')],
      reservaTramitacaoId: pessoaId('Jonas'), nivelAcompanhamento: 'Técnico e Produtora',
      controleNumero: '318', reservaId: '1302',
    }),
    base({
      id: 'sol-07', protocolo: 'CE-2027-0007', status: 'concluido', tipo: 'Visita',
      nomeEvento: 'Visita técnica ao Unitec', data: '2027-03-04', campus: 'SL',
      localNome: 'Unitec 1', publicoEstimado: 35, horaInicio: '14:00', horaFim: '16:00',
      centroCusto: 'CC-UNITEC-01', aprovadorCustoNome: 'Coordenação Unitec', aprovadorCustoSetor: 'UNITEC',
      aprovadorCustoEmail: 'unitec@unisinos.br', unidade: 'UNITEC',
      produtorResponsavelId: pessoaId('Brunna'), equipeExecucaoIds: [pessoaId('Brunna')],
    }),
    base({
      id: 'sol-08', protocolo: 'CE-2027-0008', status: 'devolvido', tipo: 'Promocional',
      nomeEvento: 'Feira de Profissões — estande', data: '2027-06-10', campus: 'SL',
      localNome: 'Hall de entrada', publicoEstimado: 200,
      motivoDevolucao: 'Falta informar o Centro de Custo e o aprovador.',
      centroCusto: '',
    }),
    base({
      id: 'sol-09', protocolo: 'CE-2027-0009', status: 'adiado', tipo: 'Exposição',
      nomeEvento: 'Mostra de Fotografia', data: '2027-08-19', campus: 'POA',
      localNome: 'ELFV', publicoEstimado: 70,
      centroCusto: 'CC-IND-33', aprovadorCustoNome: 'Lia Prado', aprovadorCustoSetor: 'Indústria Criativa',
      aprovadorCustoEmail: 'lia.prado@unisinos.br',
    }),
    base({
      id: 'sol-10', protocolo: 'CE-2027-0010', status: 'cancelado', tipo: 'Reunião',
      nomeEvento: 'Reunião de alinhamento cancelada', data: '2027-04-02', campus: 'SL',
      localNome: 'Sala CONSUN', publicoEstimado: 18, horaInicio: '10:00', horaFim: '11:00',
      centroCusto: 'CC-DAPF-02', aprovadorCustoNome: 'DAPF', aprovadorCustoSetor: 'DAPF',
      aprovadorCustoEmail: 'dapf@unisinos.br',
    }),
    base({
      id: 'sol-11', protocolo: 'CE-2027-0011', status: 'confirmado', tipo: 'Acadêmico',
      nomeEvento: 'Formatura Escola de Direito 2027/1', data: '2027-08-20', campus: 'SL',
      localNome: 'Anfiteatro Padre Werner', publicoEstimado: 680, horaInicio: '19:00', horaFim: '22:30',
      montagemInicio: '08:00', desmontagem: '23:30', cursoArea: 'Direito', unidade: 'DGRAD',
      ehFormatura: true, nivelAtencao: 'alta', janelaAntes: 14, janelaDepois: 3,
      produtorResponsavelId: pessoaId('Rafaela'),
      tecnicoResponsavelId: pessoaId('Rafael'),
      reservaTramitacaoId: pessoaId('Jonas'),
      nivelAcompanhamento: 'Técnico e Produtora',
      aberturaPortas: '18:00',
      horarioObservacao: 'Sessão única · coffee da comissão às 17:30',
      controleNumero: '340', reservaId: '1410',
      equipeExecucaoIds: [],
      precisaMobiliario: true, mobiliarioSolicitado: false, mobiliarioObs: 'Palco e cadeiras extras no anfiteatro',
      subatividades: [
        { id: 'sub-11-m', tipo: 'montagem', data: '2027-08-19', horaInicio: '08:00', horaFim: '18:00', localNome: 'Anfiteatro Padre Werner' },
        { id: 'sub-11-e', tipo: 'ensaio', data: '2027-08-19', horaInicio: '19:00', horaFim: '21:00', localNome: 'Anfiteatro Padre Werner' },
        { id: 'sub-11-d', tipo: 'desmontagem', data: '2027-08-21', horaInicio: '08:00', horaFim: '12:00', localNome: 'Anfiteatro Padre Werner' },
      ],
      checklistFormatura: { pre_reserva: true, uagrad: true },
    }),
    base({
      id: 'sol-12', protocolo: 'CE-2027-0012', status: 'confirmado', tipo: 'Acadêmico',
      nomeEvento: 'Mesa-redonda de Pesquisa', data: '2027-08-18', campus: 'SL',
      localNome: 'Sala CONSUN', publicoEstimado: 40, horaInicio: '14:00', horaFim: '17:00',
      produtorResponsavelId: pessoaId('Kelly'),
      tecnicoResponsavelId: pessoaId('Matheus'),
      equipeExecucaoIds: [pessoaId('Kelly'), pessoaId('Matheus')],
      reservaTramitacaoId: pessoaId('Jonas'),
      nivelAcompanhamento: 'Técnico e Produtora',
      aberturaPortas: '13:30',
      montagemInicio: '12:00',
      horarioObservacao: 'Chegar antes para som e projeção',
      controleNumero: '333', reservaId: '1398',
      precisaLimpeza: true, limpezaSolicitada: false, limpezaObs: 'Limpeza após coffee da mesa-redonda',
      temInscricao: true,
      checklistInscricao: { projeto: true, revisao: true },
    }),
    base({
      id: 'sol-13', protocolo: 'CE-2027-0013', status: 'confirmado', tipo: 'Cedência',
      nomeEvento: 'Espetáculo Musical — Exemplo Planner', data: '2027-03-13', campus: 'SL',
      localNome: 'Anfiteatro Padre Werner', publicoEstimado: 500, horaInicio: '20:00', horaFim: '22:00',
      montagemInicio: '08:00', unidade: 'LOCAÇÃO',
      centroCusto: 'CC-LOC-011', aprovadorCustoNome: 'Locação', aprovadorCustoSetor: 'Locação',
      aprovadorCustoEmail: 'locacao@unisinos.br',
      produtorResponsavelId: pessoaId('Brunna'),
      equipeExecucaoIds: [pessoaId('Brunna'), pessoaId('Marcus'), pessoaId('Marlon')],
      precisaLimpeza: true, limpezaSolicitada: true, limpezaSolicitadaEm: '2027-03-13T22:40:00',
      limpezaObs: 'Limpeza do anfiteatro solicitada após o espetáculo',
    }),
    base({
      id: 'sol-14', protocolo: 'CE-2027-0014', status: 'aguardando_gestao_academica', tipo: 'Acadêmico',
      nomeEvento: 'Formatura Psicologia 2027/1', data: '2027-08-27', campus: 'POA',
      localNome: 'Teatro Unisinos', publicoEstimado: 320, cursoArea: 'Psicologia',
      ehFormatura: true, nivelAtencao: 'alta', janelaAntes: 14, janelaDepois: 3,
    }),
    base({
      id: 'sol-15', protocolo: 'CE-2027-0015', status: 'confirmado', tipo: 'Institucional',
      nomeEvento: 'Recepção de calouros POA', data: '2027-08-18', campus: 'POA',
      localNome: 'TEDU 803 a 806', publicoEstimado: 160, horaInicio: '09:00', horaFim: '12:00',
      centroCusto: 'CC-DMR-08', aprovadorCustoNome: 'DMR', aprovadorCustoSetor: 'DMR',
      aprovadorCustoEmail: 'dmr@unisinos.br',
      produtorResponsavelId: pessoaId('Produtora POA 1'),
      unidade: 'DMR',
      precisaLimpeza: true, limpezaSolicitada: false, limpezaObs: 'Limpeza após a recepção de calouros',
      precisaMobiliario: true, mobiliarioSolicitado: false, mobiliarioObs: 'Mesas extras nas salas TEDU',
    }),
    base({
      id: 'sol-16', protocolo: 'CE-2027-0016', status: 'em_triagem', tipo: 'Acadêmico',
      nomeEvento: 'Mesa redonda de Pesquisa 2027', data: '2027-08-18', campus: 'SL',
      localNome: 'Sala CONSUN', publicoEstimado: 36, horaInicio: '18:00', horaFim: '20:00',
      cursoArea: 'Administração', unidade: 'DGRAD', unidadeResponsavel: 'DGRAD - Diretoria Acadêmica de Graduação',
      reservaId: '1366', centroCusto: '',
    }),
    base({
      id: 'sol-17', protocolo: 'CE-2027-0017', status: 'confirmado', tipo: 'Institucional',
      nomeEvento: 'Encontro de integração sem CC', data: '2027-08-19', campus: 'SL',
      localNome: 'A definir', publicoEstimado: 0, horaInicio: '10:00', horaFim: '12:00',
      unidade: '', cursoArea: '',
    }),
    base({
      id: 'sol-18', protocolo: 'CE-2027-0018', status: 'confirmado', tipo: 'Institucional',
      nomeEvento: 'Reunião de alinhamento da próxima semana', data: '2027-08-25', campus: 'SL',
      localNome: 'Sala CONSUN', publicoEstimado: 22, horaInicio: '09:00', horaFim: '10:30',
      centroCusto: 'CC-REIT-118', aprovadorCustoNome: 'Marina Lopes', aprovadorCustoSetor: 'Reitoria',
      aprovadorCustoEmail: 'marina.lopes@unisinos.br', unidade: 'REITORIA', cursoArea: 'Institucional',
      produtorResponsavelId: pessoaId('Kelly'),
      equipeExecucaoIds: [],
    }),
    base({
      id: 'sol-19', protocolo: 'CE-2027-0019', status: 'em_triagem', tipo: 'Institucional',
      nomeEvento: 'Café com a Reitoria', data: '2027-09-02', campus: 'SL',
      localNome: 'Sala CONSUN', publicoEstimado: 28, horaInicio: '08:30', horaFim: '10:00',
      centroCusto: 'CC-REIT-121', aprovadorCustoNome: 'Marina Lopes', aprovadorCustoSetor: 'Reitoria',
      aprovadorCustoEmail: 'marina.lopes@unisinos.br', unidade: 'REITORIA', cursoArea: 'Institucional',
    }),
    base({
      id: 'sol-20', protocolo: 'CE-2027-0020', status: 'transferido', tipo: 'Institucional',
      nomeEvento: 'Encontro de lideranças transferido', data: '2027-08-18', campus: 'SL',
      localNome: 'Auditório Biblioteca', publicoEstimado: 60, horaInicio: '16:00', horaFim: '18:00',
      centroCusto: 'CC-REIT-130', aprovadorCustoNome: 'Marina Lopes', aprovadorCustoSetor: 'Reitoria',
      aprovadorCustoEmail: 'marina.lopes@unisinos.br', unidade: 'REITORIA',
      produtorResponsavelId: pessoaId('Jamille'),
    }),
    base({
      id: 'sol-21', protocolo: 'CE-2027-0021', status: 'confirmado', tipo: 'Atividade de Aula',
      nomeEvento: 'Liga de Empreendedorismo — encontro aberto', data: '2027-08-18', campus: 'SL',
      localNome: 'Auditório Biblioteca', publicoEstimado: 45, horaInicio: '19:00', horaFim: '21:30',
      cursoArea: 'Administração', unidade: 'DGRAD',
      nivelAcompanhamento: 'Apenas no início',
    }),
    base({
      id: 'sol-22', protocolo: 'CE-2027-0022', status: 'confirmado', tipo: 'Institucional',
      nomeEvento: 'Recital noturno no Anfiteatro', data: '2027-08-19', campus: 'SL',
      localNome: 'Sala de Concertos', publicoEstimado: 220, horaInicio: '20:00', horaFim: '22:00',
      tecnicoResponsavelId: pessoaId('Matheus'),
      equipeExecucaoIds: [pessoaId('Matheus')],
      nivelAcompanhamento: 'Técnico',
    }),
  ]

  const pessoas = equipeCatalogo.map((p) => completarAcesso({ ...p, horarioPadrao: horarioDemo(p) }))
  const escala = montarEscalaDemo(pessoas)
  let proximoReserva = 1366
  const usados = new Set(solicitacoes.map((item) => item.reservaId).filter(Boolean))
  for (const item of solicitacoes) {
    if (item.reservaId) continue
    while (usados.has(String(proximoReserva))) proximoReserva += 1
    item.reservaId = String(proximoReserva)
    usados.add(item.reservaId)
    proximoReserva += 1
  }

  return {
    pessoas,
    solicitacoes,
    escala,
    sessaoId: 'eq-adriano',
    bufferMontagemMin: 15,
    bufferDesmontagemMin: 15,
    modelosInformativo: MODELOS_PADRAO,
    dataFechamentoBanco: '2027-04-30',
    diasBloqueadosBanco: ['2027-04-28', '2027-04-29', '2027-04-30'],
    portaEntrada: 'equipe',
    locaisRemovidos: [],
    duplicidadesIgnoradas: [],
    fichasLocal: locaisParaEquipe(locais).filter((l) => l.capacidade >= 40).slice(0, 24).map((l) => fichaLocalPadrao(l)),
    formaturas: [
      {
        solicitacaoId: 'sol-11',
        musicas: { entrada: 'Hino institucional', juramento: 'Tema da turma', colacao: 'Marcha acadêmica', saida: 'Tema livre', responsavelEdicao: 'Arthur' },
        cerimonial: { roteiro: 'Abertura, juramento, colação, homenagens e encerramento.', mestreCerimonias: 'Rafaela', mesaAutoridades: 'Reitoria, Direção da Escola, paraninfo' },
        entrada: { ordemChamada: 'Ordem alfabética por curso', protocolo: 'Formandos entram após a mesa' },
        homenagem: { homenageados: 'Paraninfo e patrono', placas: '2 placas', falas: 'Paraninfo e orador' },
        formandos: [
          { id: 'f1', nome: 'Ana Clara Mendes', turma: 'Direito A', musica: 'Tema da turma', status: 'Pendente' },
          { id: 'f2', nome: 'Bruno Henrique Alves', turma: 'Direito B', musica: 'Hino da formatura', status: 'Presente' },
          { id: 'f3', nome: 'Camila Rocha', turma: 'Direito A', musica: 'Canção do curso', status: 'Cancelado' },
          { id: 'f4', nome: 'Diego Martins', turma: 'Direito B', musica: 'Marcha acadêmica', status: 'Pendente' },
          { id: 'f5', nome: 'Elena Souza', turma: 'Direito A', musica: 'Tema livre', status: 'Pendente' },
        ],
      },
    ],
    grandesEventos: [
      {
        solicitacaoId: 'sol-04',
        orcamentos: [
          { id: 'o1', item: 'Som e luz', fornecedor: 'Áudio POA', valor: 4200, status: 'Em cotação' },
          { id: 'o2', item: 'Som e luz', fornecedor: 'Luz Campus', valor: 3900, status: 'Em cotação' },
          { id: 'o3', item: 'Som e luz', fornecedor: 'Palco Sul', valor: 4500, status: 'Em cotação' },
        ],
        rms: [{ id: 'r1', numeroRm: 'RM-2027-014', fornecedor: 'Áudio POA', status: 'Aguardando aprovação' }],
        emails: [{ id: 'e1', quando: '2027-03-01', de: 'Caroline', para: 'Suprimentos', assunto: 'Cotação Aula Magna', status: 'Enviado', aprovador: 'Adriano' }],
      },
      {
        solicitacaoId: 'sol-05',
        orcamentos: [
          { id: 'o4', item: 'Locação complementar', fornecedor: 'Cena Aberta', valor: 1800, status: 'Aprovado' },
        ],
        rms: [{ id: 'r2', numeroRm: 'RM-2027-021', fornecedor: 'Cena Aberta', status: 'Faturado' }],
        emails: [{ id: 'e2', quando: '2027-02-20', de: 'Jonas', para: 'Locação', assunto: 'Aprovação do espetáculo', status: 'Respondido', aprovador: 'Catia' }],
      },
    ],
  }
}

function somarHorario(hora: string, minutos: number): string {
  const [h, m] = hora.split(':').map(Number)
  const total = (h ?? 0) * 60 + (m ?? 0) + minutos
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function horarioDemo(p: Pessoa): HorarioPadrao {
  if (p.apelido === 'Rafael') {
    const h = aplicarDiasUteis(horarioPadraoBase('8h'), '13:00', '22:00')
    return { ...h, bancoHorasInicialMin: 270 }
  }
  if (p.apelido === 'Jonas') {
    const h = aplicarDiasUteis(horarioPadraoBase('8h'), '12:00', '21:00')
    return { ...h, bancoHorasInicialMin: -75 }
  }
  if (p.apelido === 'Arthur' || p.apelido === 'Marlon') {
    const h = aplicarDiasUteis(horarioPadraoBase('6h'), '14:00', '20:15')
    h.dias[6] = { trabalha: true, entrada: '14:00', saida: '20:15' }
    h.dias[1] = { trabalha: false, entrada: '14:00', saida: '20:15' }
    return { ...h, bancoHorasInicialMin: p.apelido === 'Arthur' ? 90 : 0 }
  }
  if (p.apelido === 'Marcus') {
    return { ...aplicarDiasUteis(horarioPadraoBase('6h'), '08:00', '14:15'), bancoHorasInicialMin: 45 }
  }
  if (p.apelido === 'Julia' || p.apelido === 'Estagiária POA') {
    const h = horarioPadraoBase('6h')
    return { ...h, intervaloMin: p.apelido === 'Julia' ? 60 : 15, cargaDiariaMin: 360 }
  }
  if (p.apelido === 'Caroline') {
    return { ...horarioPadraoBase('8h'), bancoHorasInicialMin: 150 }
  }
  if (p.apelido === 'Brunna') {
    const h = horarioPadraoBase('8h')
    h.dias[3] = { trabalha: false, entrada: '08:00', saida: '17:00' }
    h.dias[6] = { trabalha: true, entrada: '08:00', saida: '17:00' }
    return { ...h, bancoHorasInicialMin: -30 }
  }
  return { ...horarioPadraoBase(p.perfilPlanner === 'Estagiária' ? '6h' : '8h'), bancoHorasInicialMin: 0 }
}

function montarEscalaDemo(pessoas: Pessoa[]): EscalaDia[] {
  const semana = startOfWeekMonday('2027-08-18')
  const dias = Array.from({ length: 7 }, (_, i) => addDays(semana, i))
  const escala: EscalaDia[] = []
  for (const p of pessoas.filter((x) => ['produtor', 'tecnico', 'responsavel_escala', 'coordenador'].includes(x.papel))) {
    for (const data of dias) {
      const dow = new Date(`${data}T12:00:00`).getDay() as DiaSemana
      const padrao = p.horarioPadrao.dias[dow]
      let status: StatusDiaEscala = padrao.trabalha ? 'trabalho' : 'folga'
      if (p.apelido === 'Brunna' && data === '2027-08-18') status = 'folga'
      if (p.apelido === 'Rafael' && data === '2027-08-18') status = 'ausencia'
      if (p.apelido === 'Jonas' && data === '2027-08-21') status = 'trabalho'
      if (p.apelido === 'Kelly' && data === '2027-08-19') status = 'compensacao'
      const entrada = p.apelido === 'Rafael' && data === '2027-08-19' ? '08:00' : padrao.entrada
      const saida = p.apelido === 'Jonas' && data === '2027-08-18' ? '23:30' : padrao.saida
      const intervalo = p.horarioPadrao.intervaloMin
      const almoco = status === 'trabalho' && entrada === padrao.entrada && entrada < '12:00'
      const saida1Base = status !== 'trabalho' ? undefined : almoco ? '12:00' : somarHorario(entrada, 180)
      const entrada2Base = saida1Base ? somarHorario(saida1Base, intervalo) : undefined
      const extraKelly = status === 'trabalho' && p.apelido === 'Kelly' && data === '2027-08-18'
      const entrada2 = extraKelly ? '18:00' : entrada2Base
      const saida2 = extraKelly ? '21:00' : (status === 'trabalho' ? saida : undefined)
      const saida1 = extraKelly ? '17:00' : saida1Base
      escala.push({
        id: `esc-${p.id}-${data}`,
        pessoaId: p.id,
        data,
        tipo: tipoFromStatus(status),
        status,
        codigo: status === 'ausencia' ? 'ferias' : status === 'compensacao' ? 'compensacao' : status === 'folga' ? 'folga' : 'trabalho',
        turno: entrada >= '12:00' ? 'T/N' : 'M/T',
        turnoInicio: status === 'trabalho' ? entrada : undefined,
        turnoFim: status === 'trabalho' ? (saida2 ?? saida) : undefined,
        entrada1: status === 'trabalho' ? entrada : undefined,
        saida1: status === 'trabalho' ? saida1 : undefined,
        entrada2,
        saida2,
        localNome: status === 'trabalho' ? (p.campus === 'POA' ? 'Campus POA' : 'Campus SL') : undefined,
        reservaIds: p.apelido === 'Kelly' && data === '2027-08-18' ? ['1398'] : [],
        abrirLocal: p.apelido === 'Rafael' && data === '2027-08-19',
        horarioDiferenciado: (p.apelido === 'Jonas' && data === '2027-08-18') || (p.apelido === 'Rafael' && data === '2027-08-19'),
        freelancer: false,
        campus: p.campus === 'POA' ? 'POA' : 'SL',
        eventoIds: [],
      })
    }
  }
  return escala
}

export const STATUS_DEMO: StatusFluxo[] = [
  'solicitado', 'em_triagem', 'aguardando_gestao_academica', 'aguardando_produtor',
  'produtor_definido', 'confirmado', 'concluido', 'devolvido', 'adiado', 'transferido', 'cancelado',
]
