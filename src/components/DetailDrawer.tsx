import { useEffect, useMemo, useRef, useState } from 'react'
import { lerRascunho, salvarRascunho } from '../lib/intranetSession'
import { ACOMPANHAMENTO_OFICIAL, ATENCAO_LABEL, STATUS_LABEL, type Solicitacao, type StatusFluxo, type TipoSubatividade } from '../types'
import { formatDateBR } from '../lib/dates'
import { CHECKLIST_FORMATURA, CHECKLIST_INSCRICAO, progressoChecklist } from '../lib/checklists'
import { eventoSegueGestaoAcademica, exigeGestaoAcademicaEvento, validarAprovacaoAcademica } from '../lib/workflow'
import { eventoAcademicoSemCc } from '../lib/centroCustoUnidade'
import { montarEmailGestaoAcademica } from '../lib/emailGestaoAcademica'
import { podeAprovarGestao, podeDefinirProdutor, podeGerirEscala, podeTriar } from '../lib/permissions'
import { atualizarSolicitacao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { sugerirEquipeExecucao } from '../lib/scheduleSuggestion'
import { alertasDoEvento } from '../services/alerts'
import { detectarConflitosSala } from '../lib/conflicts'
import { MODELOS_PADRAO, montarInformativo } from '../lib/informativos'
import { useNavigate } from 'react-router-dom'
import { DiasEventoEditor, separarDias } from './DiasEventoEditor'
import { diasDoEvento, removerSubatividade } from '../lib/diasEvento'
import { EquipeAlocada } from './EquipeAlocada'
import { IndicadorLimpezaLocal } from './IndicadorLimpezaLocal'
import { DuplicidadeModal } from './DuplicidadeModal'
import { possiveisDuplicatas } from '../services/alerts'
import { ChecklistNotasSecao } from './ChecklistNotasSecao'

export function DetailDrawer({ item, onClose, pagina = false }: { item: Solicitacao; onClose: () => void; pagina?: boolean }) {
  const navigate = useNavigate()
  const sessao = useSessao()
  const state = useAppState()
  const atual = state.solicitacoes.find((s) => s.id === item.id) ?? item
  const [aba, setAba] = useState<'evento' | 'alertas' | 'informativos'>('evento')
  const [cc, setCc] = useState(atual.centroCusto ?? '')
  const [motivo, setMotivo] = useState('')
  const [produtorId, setProdutorId] = useState(atual.produtorResponsavelId ?? '')
  const [erro, setErro] = useState('')
  const [dataLocalOk, setDataLocalOk] = useState(Boolean(atual.triagemDataLocalOk))
  const [custosOk, setCustosOk] = useState(Boolean(atual.triagemCustosOk))
  const [emailsObs, setEmailsObs] = useState(atual.triagemEmailsObs ?? '')
  const [abrirInscricao, setAbrirInscricao] = useState(Boolean(atual.temInscricao))
  const [abrirFormatura, setAbrirFormatura] = useState(Boolean(atual.ehFormatura))
  const [subTipo, setSubTipo] = useState<TipoSubatividade>('montagem')
  const [subData, setSubData] = useState(atual.data)
  const [subInicio, setSubInicio] = useState('')
  const [subFim, setSubFim] = useState('')
  const modelos = state.modelosInformativo?.length ? state.modelosInformativo : MODELOS_PADRAO
  const [modeloId, setModeloId] = useState(modelos[0]?.id ?? '')
  const modelo = modelos.find((m) => m.id === modeloId) ?? modelos[0]
  const preenchido = modelo ? montarInformativo(modelo, atual, state.pessoas) : { assunto: '', corpo: '' }
  const [assunto, setAssunto] = useState(preenchido.assunto)
  const [corpo, setCorpo] = useState(preenchido.corpo)
  const produtores = state.pessoas.filter((p) => p.papel === 'produtor' || p.papel === 'coordenador')
  const sugestoes = useMemo(
    () => sugerirEquipeExecucao({ evento: atual, pessoas: state.pessoas, eventos: state.solicitacoes, escala: state.escala }).slice(0, 5),
    [atual, state],
  )
  const alertas = alertasDoEvento(atual, state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala, duplicidadesIgnoradas: state.duplicidadesIgnoradas })
  const [duplicidadeAberta, setDuplicidadeAberta] = useState(false)
  const chaveRascunho = `evento:${atual.id}`
  const pularSalvarRascunho = useRef(true)

  useEffect(() => {
    pularSalvarRascunho.current = true
    const salvo = lerRascunho(chaveRascunho)?.dados as {
      cc?: string
      motivo?: string
      produtorId?: string
      emailsObs?: string
      assunto?: string
      corpo?: string
      aba?: 'evento' | 'alertas' | 'informativos'
    } | undefined
    if (!salvo) return
    if (typeof salvo.cc === 'string') setCc(salvo.cc)
    if (typeof salvo.motivo === 'string') setMotivo(salvo.motivo)
    if (typeof salvo.produtorId === 'string') setProdutorId(salvo.produtorId)
    if (typeof salvo.emailsObs === 'string') setEmailsObs(salvo.emailsObs)
    if (typeof salvo.assunto === 'string') setAssunto(salvo.assunto)
    if (typeof salvo.corpo === 'string') setCorpo(salvo.corpo)
    if (salvo.aba) setAba(salvo.aba)
  }, [chaveRascunho])

  useEffect(() => {
    if (pularSalvarRascunho.current) {
      pularSalvarRascunho.current = false
      return
    }
    salvarRascunho(chaveRascunho, `/evento/${atual.id}`, { cc, motivo, produtorId, emailsObs, assunto, corpo, aba })
  }, [chaveRascunho, atual.id, cc, motivo, produtorId, emailsObs, assunto, corpo, aba])
  const duplicata = possiveisDuplicatas(atual, state.solicitacoes, state.duplicidadesIgnoradas)[0]
  const conflitos = detectarConflitosSala(state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin)
    .filter((c) => c.aId === atual.id || c.bId === atual.id)
  const interno = sessao.papel !== 'solicitante'
  const mostrarEmailGa = eventoAcademicoSemCc(atual)

  function mudar(status: StatusFluxo, extra: Partial<Solicitacao> = {}, detalhe?: string) {
    atualizarSolicitacao(atual.id, { status, ...extra }, {
      id: crypto.randomUUID(),
      quando: new Date().toISOString(),
      quemId: sessao.id,
      quemNome: sessao.nome,
      acao: STATUS_LABEL[status],
      detalhe: detalhe ?? `Status alterado para ${STATUS_LABEL[status]}`,
    })
    setErro('')
  }

  function escolherModelo(id: string) {
    setModeloId(id)
    const prox = modelos.find((m) => m.id === id)
    if (!prox) return
    const texto = montarInformativo(prox, atual, state.pessoas)
    setAssunto(texto.assunto)
    setCorpo(texto.corpo)
  }

  function confirmarTriagem() {
    if (!dataLocalOk || !custosOk) {
      setErro('Marque a disponibilidade de data/local e a verificação de custos.')
      return
    }
    const extra = {
      triagemDataLocalOk: true,
      triagemCustosOk: true,
      triagemEmailsObs: emailsObs,
    }
    if (eventoSegueGestaoAcademica(atual)) {
      mudar('aguardando_gestao_academica', extra, 'Data/local conferidos; custos seguem para a Gestão Acadêmica')
      return
    }
    mudar('aguardando_produtor', extra, 'Data/local confirmados e evento enviado para a Agenda')
  }

  return (
    <>
      {!pagina && <div className="drawer-backdrop" onClick={onClose} />}
      <aside className={pagina ? 'card stack evento-pagina tela-mobile-polegar' : 'drawer'} role="dialog" aria-label="Detalhe do evento">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="badge">{atual.protocolo}{atual.reservaId ? ` · [${atual.reservaId}]` : ''}</span>
          <button className="btn ghost" type="button" onClick={onClose}>{pagina ? 'Voltar' : 'Fechar'}</button>
        </div>
        {!pagina && (
          <div className="acoes-pagina">
            <button className="btn secondary" type="button" data-testid="abrir-tela-cheia" onClick={() => navigate(`/evento/${atual.id}`)}>Abrir em tela cheia</button>
          </div>
        )}
        <h2>{atual.nomeEvento}</h2>
        <p className="muted" data-testid="subtitulo-evento">{atual.tipo}{atual.ehFormatura ? ' · Formatura' : ''} · {atual.campus} · {formatDateBR(atual.data)}</p>
        <span className={`badge ${atual.status === 'aguardando_produtor' ? 'orange' : atual.status === 'cancelado' || atual.status === 'adiado' || atual.status === 'transferido' ? 'amarelo' : ''}`} data-testid="status-evento">{STATUS_LABEL[atual.status]}</span>
        {interno && <EquipeAlocada evento={atual} />}
        {interno && atual.localId && <IndicadorLimpezaLocal localId={atual.localId} referencia={atual} />}
        {interno && <ChecklistNotasSecao eventoId={atual.id} />}

        {interno && (
          <div className="row" style={{ marginTop: 14 }}>
            <button className={`btn ${aba === 'evento' ? '' : 'secondary'}`} type="button" onClick={() => setAba('evento')}>Evento</button>
            <button className={`btn ${aba === 'alertas' ? '' : 'secondary'}`} type="button" onClick={() => setAba('alertas')}>Alertas {alertas.length ? `(${alertas.length})` : ''}</button>
            <button className={`btn ${aba === 'informativos' ? '' : 'secondary'}`} type="button" onClick={() => setAba('informativos')}>Informativos</button>
          </div>
        )}

        {aba === 'evento' && (
          <div className={pagina ? 'evento-pagina-grid' : undefined}>
          <div className={pagina ? 'evento-col-principal' : undefined}>
            <div className="stack" style={{ marginTop: 16 }}>
              <div><strong>Campus / local</strong><div>{atual.campus} · {atual.localNome}</div></div>
              <div><strong>Nº Controle / ID da reserva</strong><div data-testid="id-reserva-evento">{atual.reservaId ? `[${atual.reservaId}]` : 'Ainda não informado'}{atual.controleNumero ? ` · Controle ${atual.controleNumero}` : ''}</div></div>
              <div><strong>Horário do evento</strong><div>{atual.horaInicio} às {atual.horaFim}</div></div>
              <div><strong>Abertura de portas</strong><div>{atual.aberturaPortas || '—'}</div></div>
              <div><strong>Montagem / desmontagem</strong><div>{atual.montagemInicio || '—'} · {atual.desmontagem || '—'}</div></div>
              {atual.horarioObservacao && <div><strong>Observação de horário</strong><div>{atual.horarioObservacao}</div></div>}
              <div><strong>Público</strong><div>{atual.publicoEstimado} · {atual.formato}{atual.participantesInternos !== undefined || atual.participantesExternos !== undefined ? ` · internos ${atual.participantesInternos ?? '—'} · externos ${atual.participantesExternos ?? 0}` : ''}</div></div>
              {atual.fornecedores?.length ? <div><strong>Fornecedores</strong><div>{atual.fornecedores.map((item) => `${item.empresa || 'Fornecedor'}${item.cpfCnpj ? ` · CPF ou CNPJ ${item.cpfCnpj}` : ''}${item.horarioChegada ? ` · chegada ${item.horarioChegada}` : ''}`).join('; ')}</div></div> : null}
              <div><strong>Solicitante</strong><div>{atual.solicitanteNome} · {atual.solicitanteEmail}</div></div>
              <div><strong>Unidade demandante</strong><div>{atual.unidade || '—'}</div></div>
              <div><strong>Centro de Custo</strong><div>{atual.centroCusto || 'Ainda não informado'}</div></div>
              {atual.aprovadorCustoNome && <div><strong>Aprovador do custo</strong><div>{atual.aprovadorCustoNome} · {atual.aprovadorCustoSetor} · {atual.aprovadorCustoEmail}</div></div>}
              <div><strong>Reserva / tramitação</strong><div>{state.pessoas.find((p) => p.id === atual.reservaTramitacaoId)?.apelido || 'A definir'}</div></div>
              <div><strong>Produtor(a) / Técnico Responsável</strong><div>{state.pessoas.find((p) => p.id === atual.produtorResponsavelId)?.nome || 'A definir'}{atual.tecnicoResponsavelId ? ` · ${state.pessoas.find((p) => p.id === atual.tecnicoResponsavelId)?.apelido}` : ''}</div></div>
              <div><strong>Nível de acompanhamento</strong><div>{atual.nivelAcompanhamento || '—'}</div></div>
              {!pagina && <div><strong>Operação do dia</strong><div>{atual.equipeExecucaoIds.map((id) => state.pessoas.find((p) => p.id === id)?.apelido).filter(Boolean).join(', ') || 'Definido na escala'}</div></div>}
              <div><strong>Atenção</strong><div>{ATENCAO_LABEL[atual.nivelAtencao]} · janela {atual.janelaAntes}d antes / {atual.janelaDepois}d depois</div></div>
              {atual.motivoDevolucao && <div className="badge orange">Devolvido: {atual.motivoDevolucao}</div>}
            </div>

            {interno && (
              <div className="card stack" style={{ marginTop: 16 }}>
                <label><input type="checkbox" checked={Boolean(atual.ehFormatura)} onChange={(e) => atualizarSolicitacao(atual.id, { ehFormatura: e.target.checked, nivelAtencao: e.target.checked ? 'alta' : atual.nivelAtencao, janelaAntes: e.target.checked ? 14 : atual.janelaAntes, janelaDepois: e.target.checked ? 3 : atual.janelaDepois })} /> Formatura</label>
                <label><input type="checkbox" checked={Boolean(atual.temInscricao)} onChange={(e) => atualizarSolicitacao(atual.id, { temInscricao: e.target.checked })} /> Evento com inscrição</label>
                <label><input type="checkbox" checked={Boolean(atual.precisaLimpeza)} onChange={(e) => atualizarSolicitacao(atual.id, { precisaLimpeza: e.target.checked })} /> Precisa de limpeza</label>
                <label><input type="checkbox" checked={Boolean(atual.precisaMobiliario)} onChange={(e) => atualizarSolicitacao(atual.id, { precisaMobiliario: e.target.checked })} /> Precisa de movimentação de mobiliário</label>
                <DiasEventoEditor
                  dias={diasDoEvento(atual)}
                  onChange={(dias) => {
                    const { principal, extras } = separarDias(dias)
                    atualizarSolicitacao(atual.id, {
                      data: principal.data,
                      horaInicio: principal.horaInicio,
                      horaFim: principal.horaFim,
                      horarioObservacao: principal.observacao || undefined,
                      diasExtras: extras,
                    })
                  }}
                />
                <div className="grid-2">
                  <div className="field"><label>Nº Controle</label><input value={atual.controleNumero ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { controleNumero: e.target.value })} /></div>
                  <div className="field"><label>ID da reserva</label><input value={atual.reservaId ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { reservaId: e.target.value })} /></div>
                  <div className="field"><label>Abertura de portas</label><input type="time" value={atual.aberturaPortas ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { aberturaPortas: e.target.value })} /></div>
                  <div className="field"><label>Montagem</label><input type="time" value={atual.montagemInicio ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { montagemInicio: e.target.value })} /></div>
                  <div className="field"><label>Desmontagem</label><input type="time" value={atual.desmontagem ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { desmontagem: e.target.value })} /></div>
                  <div className="field"><label>Observação de horário</label><input value={atual.horarioObservacao ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { horarioObservacao: e.target.value })} placeholder="Sessões, coffee..." /></div>
                </div>
                <div className="field">
                  <label>Quem fez a reserva / tramitou</label>
                  <select value={atual.reservaTramitacaoId ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { reservaTramitacaoId: e.target.value || undefined })}>
                    <option value="">Selecione</option>
                    {state.pessoas.filter((p) => p.papel !== 'solicitante').map((p) => <option key={p.id} value={p.id}>{p.apelido}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Nível de acompanhamento</label>
                  <select value={atual.nivelAcompanhamento ?? ''} onChange={(e) => atualizarSolicitacao(atual.id, { nivelAcompanhamento: e.target.value })}>
                    <option value="">Selecione</option>
                    {ACOMPANHAMENTO_OFICIAL.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div className="stack">
                  <strong>Montagem, desmontagem e ensaio</strong>
                  {(atual.subatividades ?? []).map((s) => (
                    <div className="suggest" key={s.id}>
                      <strong>{s.tipo} · {formatDateBR(s.data)}</strong>
                      <div className="motivo">{s.horaInicio || 'sem horário'}{s.horaFim ? `–${s.horaFim}` : ''} · {s.localNome || atual.localNome}</div>
                      <button className="btn secondary" type="button" data-testid={`remover-sub-${s.id}`} onClick={() => atualizarSolicitacao(atual.id, { subatividades: removerSubatividade(atual.subatividades, s.id) })}>Remover</button>
                    </div>
                  ))}
                  <div className="grid-2">
                    <select value={subTipo} onChange={(e) => setSubTipo(e.target.value as TipoSubatividade)}>
                      <option value="montagem">Montagem</option>
                      <option value="desmontagem">Desmontagem</option>
                      <option value="ensaio">Ensaio</option>
                    </select>
                    <input type="date" value={subData} onChange={(e) => setSubData(e.target.value)} />
                    <input type="time" value={subInicio} onChange={(e) => setSubInicio(e.target.value)} />
                    <input type="time" value={subFim} onChange={(e) => setSubFim(e.target.value)} />
                  </div>
                  <button className="btn secondary" type="button" onClick={() => {
                    const sub = { id: crypto.randomUUID(), tipo: subTipo, data: subData, horaInicio: subInicio || undefined, horaFim: subFim || undefined, localNome: atual.localNome }
                    atualizarSolicitacao(atual.id, { subatividades: [...(atual.subatividades ?? []), sub] })
                  }}>Adicionar subatividade</button>
                </div>
              </div>
            )}

            {interno && (atual.temInscricao || abrirInscricao) && (
              <details className="card" open={abrirInscricao} data-testid="checklist-inscricao" onToggle={(e) => setAbrirInscricao((e.target as HTMLDetailsElement).open)}>
                <summary>Checklist de Evento com Inscrição · {progressoChecklist(CHECKLIST_INSCRICAO, atual.checklistInscricao)}</summary>
                <div className="stack" style={{ marginTop: 10 }}>
                  {CHECKLIST_INSCRICAO.map((itemCheck) => (
                    <label key={itemCheck.id}>
                      <input type="checkbox" checked={Boolean(atual.checklistInscricao?.[itemCheck.id])} onChange={(e) => atualizarSolicitacao(atual.id, { checklistInscricao: { ...(atual.checklistInscricao ?? {}), [itemCheck.id]: e.target.checked } })} /> {itemCheck.label}
                    </label>
                  ))}
                </div>
              </details>
            )}
            {interno && (atual.ehFormatura || abrirFormatura) && (
              <details className="card" open={abrirFormatura} data-testid="checklist-formatura" onToggle={(e) => setAbrirFormatura((e.target as HTMLDetailsElement).open)}>
                <summary>Checklist de Formatura · {progressoChecklist(CHECKLIST_FORMATURA, atual.checklistFormatura)}</summary>
                <p className="muted">A formatura conta como carga contínua do produtor na Escala.</p>
                <div className="stack" style={{ marginTop: 10 }}>
                  {CHECKLIST_FORMATURA.map((itemCheck) => (
                    <label key={itemCheck.id}>
                      <input type="checkbox" checked={Boolean(atual.checklistFormatura?.[itemCheck.id])} onChange={(e) => atualizarSolicitacao(atual.id, { checklistFormatura: { ...(atual.checklistFormatura ?? {}), [itemCheck.id]: e.target.checked } })} /> {itemCheck.label}
                    </label>
                  ))}
                </div>
              </details>
            )}

            <div className="row" style={{ marginTop: 18 }}>
              {exigeGestaoAcademicaEvento(atual) && (
                <button className="btn" type="button" onClick={() => { void import('../services/excelExport').then((m) => m.baixarPlanilhaGestaoAcademica(atual)) }}>Baixar Excel Gestão Acadêmica</button>
              )}
              <button className="btn secondary" type="button" onClick={() => { void import('../services/excelExport').then((m) => m.baixarFichaCompleta(atual)) }}>Ficha completa (.xlsx)</button>
              {(atual.programacaoEvento?.length || Array.isArray(atual.respostas.programacaoLinhas)) && (
                <button className="btn secondary" type="button" onClick={() => { void import('../services/excelExport').then((m) => m.baixarProgramacaoEvento(atual)) }}>Programação do evento (.xlsx)</button>
              )}
              {(atual.corpoDocente?.length || Array.isArray(atual.respostas.corpoDocenteLinhas)) && (
                <button className="btn secondary" type="button" onClick={() => { void import('../services/excelExport').then((m) => m.baixarCorpoDocente(atual)) }}>Corpo docente (.xlsx)</button>
              )}
            </div>

            {erro && <p className="badge red" style={{ marginTop: 12 }}>{erro}</p>}

            <div className="stack" style={{ marginTop: 20 }}>
              {atual.status === 'solicitado' && podeTriar(sessao) && (
                <button className="btn" type="button" onClick={() => mudar('em_triagem')}>Iniciar triagem</button>
              )}
              {atual.status === 'em_triagem' && podeTriar(sessao) && (
                <div className="card stack" data-testid="checklist-triagem">
                  <h3>Checklist de triagem</h3>
                  <label>
                    <input type="checkbox" checked={dataLocalOk} onChange={(e) => setDataLocalOk(e.target.checked)} />
                    {' '}Disponibilidade de data/local conferida
                    {conflitos.length ? ` · ${conflitos.length} conflito(s) com buffer` : ' · sem choque de sala'}
                  </label>
                  <label>
                    <input type="checkbox" checked={custosOk} onChange={(e) => setCustosOk(e.target.checked)} />
                    {' '}Custos verificados ({eventoSegueGestaoAcademica(atual) ? 'Gestão Acadêmica' : 'CC + aprovador do solicitante'})
                  </label>
                  <div className="field">
                    <label>Registro de trocas de e-mail, se necessário</label>
                    <textarea rows={2} value={emailsObs} onChange={(e) => setEmailsObs(e.target.value)} placeholder="Resumo das trocas" />
                  </div>
                  <button className="btn" type="button" onClick={confirmarTriagem}>
                    {eventoSegueGestaoAcademica(atual)
                      ? 'Confirmar data/local e enviar para Gestão Acadêmica'
                      : 'Confirmar data/local e enviar para Agenda (Aguardando Produtor(a))'}
                  </button>
                </div>
              )}
              {mostrarEmailGa && (atual.status === 'em_triagem' || atual.status === 'aguardando_gestao_academica') && interno && (
                <EmailGestaoAcademicaBloco evento={atual} />
              )}
              {(atual.status === 'em_triagem' || atual.status === 'aguardando_gestao_academica') && mostrarEmailGa && podeTriar(sessao) && (
                <div className="card" data-testid="registrar-cc-academico">
                  <div className="field">
                    <label>CC aprovado pela Gerência Acadêmica</label>
                    <input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="Ex.: CC-DGRAD-204" />
                  </div>
                  <button className="btn" type="button" style={{ marginTop: 10 }} onClick={() => {
                    const v = validarAprovacaoAcademica(cc)
                    if (v) { setErro(v); return }
                    mudar('aguardando_produtor', { centroCusto: cc, triagemDataLocalOk: true, triagemCustosOk: true }, `CC aprovado pela Gerência Acadêmica: ${cc}`)
                  }}>Registrar CC e avançar para Aguardando Produtor(a)</button>
                </div>
              )}
              {atual.status === 'aguardando_gestao_academica' && podeAprovarGestao(sessao) && !mostrarEmailGa && (
                <div className="card">
                  <div className="field">
                    <label>Centro de Custo aprovado</label>
                    <input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="Ex.: CC-DGRAD-204" />
                  </div>
                  <button className="btn" type="button" style={{ marginTop: 10 }} onClick={() => {
                    const v = validarAprovacaoAcademica(cc)
                    if (v) { setErro(v); return }
                    mudar('aguardando_produtor', { centroCusto: cc }, `CC aprovado: ${cc}`)
                  }}>Aprovar e registrar CC</button>
                </div>
              )}
              {atual.status === 'aguardando_produtor' && podeDefinirProdutor(sessao) && (
                <div className="card">
                  <div className="field">
                    <label>Produtor responsável pelo planejamento</label>
                    <select value={produtorId} onChange={(e) => setProdutorId(e.target.value)}>
                      <option value="">Selecione</option>
                      {produtores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                  </div>
                  <button className="btn" type="button" style={{ marginTop: 10 }} onClick={() => {
                    if (!produtorId) { setErro('Escolha o produtor responsável.'); return }
                    mudar('produtor_definido', { produtorResponsavelId: produtorId }, 'Produtor responsável definido')
                  }}>Definir produtor</button>
                </div>
              )}
              {atual.status === 'aguardando_produtor' && !podeDefinirProdutor(sessao) && interno && (
                <p className="muted">Somente pessoas delegadas pelo Coordenador podem definir o Produtor Responsável.</p>
              )}
              {atual.status === 'produtor_definido' && podeTriar(sessao) && (
                <button className="btn" type="button" onClick={() => mudar('confirmado')}>Confirmar evento</button>
              )}
              {atual.status === 'confirmado' && podeTriar(sessao) && (
                <button className="btn" type="button" onClick={() => mudar('concluido')}>Marcar concluído</button>
              )}
              {podeTriar(sessao) && !['cancelado', 'concluido'].includes(atual.status) && (
                <div className="card">
                  <div className="field">
                    <label>Devolver ao solicitante</label>
                    <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo" />
                  </div>
                  <div className="row" style={{ marginTop: 10 }}>
                    <button className="btn secondary" type="button" onClick={() => {
                      if (!motivo.trim()) { setErro('Informe o motivo da devolução.'); return }
                      mudar('devolvido', { motivoDevolucao: motivo })
                    }}>Devolver</button>
                    <button className="btn secondary" type="button" onClick={() => mudar('adiado')}>Adiar</button>
                    <button className="btn secondary" type="button" onClick={() => mudar('transferido')}>Transferir</button>
                    <button className="btn alert" type="button" onClick={() => mudar('cancelado')}>Cancelar</button>
                  </div>
                </div>
              )}
            </div>

            {podeGerirEscala(sessao) && atual.status === 'confirmado' && (
              <div className="stack" style={{ marginTop: 20 }}>
                <h3>Sugestão para o dia</h3>
                <p className="muted">O sistema sugere; quem gerencia a escala confirma. A carga considera formaturas e documentação.</p>
                {sugestoes.map((s) => (
                  <div className="suggest" key={s.pessoa.id}>
                    <strong>{s.pessoa.apelido} · {s.disponivel ? 'sugerido' : 'evitar'}</strong>
                    {s.motivos.map((m) => <div className="motivo" key={m}>{m}</div>)}
                    <button className="btn secondary" type="button" style={{ marginTop: 8 }} onClick={() => {
                      const ids = Array.from(new Set([...atual.equipeExecucaoIds, s.pessoa.id]))
                      atualizarSolicitacao(atual.id, { equipeExecucaoIds: ids }, {
                        id: crypto.randomUUID(),
                        quando: new Date().toISOString(),
                        quemId: sessao.id,
                        quemNome: sessao.nome,
                        acao: 'Escala',
                        detalhe: `${s.pessoa.apelido} confirmado na execução do dia`,
                      })
                    }}>Confirmar na execução</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {pagina && (
            <aside className="evento-col-lateral stack" data-testid="evento-coluna-operacao">
              <div className="card stack">
                <strong>Equipe / operação</strong>
                <div><strong>Produtor(a)</strong><div>{state.pessoas.find((p) => p.id === atual.produtorResponsavelId)?.nome || 'A definir'}</div></div>
                <div><strong>Operação do dia</strong><div data-testid="operacao-dia-evento">{atual.equipeExecucaoIds.map((id) => state.pessoas.find((p) => p.id === id)?.apelido).filter(Boolean).join(', ') || 'Definido na escala'}</div></div>
              </div>
              <div className="card stack">
                <strong>Observações</strong>
                <div>{atual.horarioObservacao || 'Sem observação de horário.'}</div>
                {atual.limpezaObs && <div>Limpeza: {atual.limpezaObs}</div>}
                {atual.mobiliarioObs && <div>Mobiliário: {atual.mobiliarioObs}</div>}
                {atual.motivoDevolucao && <div>Devolução: {atual.motivoDevolucao}</div>}
              </div>
            </aside>
          )}
          </div>
        )}

        {aba === 'alertas' && interno && (
          <div className="stack" style={{ marginTop: 16 }} data-testid="drawer-alertas">
            {!alertas.length && <p className="muted">Nenhum alerta neste evento.</p>}
            {alertas.map((a) => (
              <div className="suggest" key={a.id}>
                <strong>{a.titulo}</strong>
                <div className="motivo">{a.detalhe}</div>
                {a.tipo === 'duplicidade' && duplicata && (
                  <button className="btn secondary" type="button" data-testid="abrir-comparacao-duplicidade" style={{ marginTop: 8 }} onClick={() => setDuplicidadeAberta(true)}>Comparar lado a lado</button>
                )}
                {a.tipo === 'limpeza' && (
                  <button className="btn secondary" type="button" style={{ marginTop: 8 }} onClick={() => atualizarSolicitacao(atual.id, {
                    limpezaSolicitada: true,
                    limpezaSolicitadaEm: new Date().toISOString(),
                  }, { id: crypto.randomUUID(), quando: new Date().toISOString(), quemId: sessao.id, quemNome: sessao.nome, acao: 'Limpeza', detalhe: 'Solicitação de limpeza marcada como feita' })}>Marcar limpeza como solicitada</button>
                )}
                {a.tipo === 'mobiliario' && (
                  <button className="btn secondary" type="button" style={{ marginTop: 8 }} onClick={() => atualizarSolicitacao(atual.id, {
                    mobiliarioSolicitado: true,
                    mobiliarioSolicitadoEm: new Date().toISOString(),
                  }, { id: crypto.randomUUID(), quando: new Date().toISOString(), quemId: sessao.id, quemNome: sessao.nome, acao: 'Mobiliário', detalhe: 'Solicitação de mobiliário marcada como feita' })}>Marcar mobiliário como solicitado</button>
                )}
              </div>
            ))}
          </div>
        )}

        {aba === 'informativos' && interno && modelo && (
          <div className="stack" style={{ marginTop: 16 }} data-testid="drawer-informativos">
            {mostrarEmailGa && <EmailGestaoAcademicaBloco evento={atual} />}
            <div className="field">
              <label>Modelo</label>
              <select value={modelo.id} onChange={(e) => escolherModelo(e.target.value)}>
                {modelos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Assunto</label>
              <input value={assunto} onChange={(e) => setAssunto(e.target.value)} />
            </div>
            <div className="field">
              <label>Corpo</label>
              <textarea rows={10} value={corpo} onChange={(e) => setCorpo(e.target.value)} />
            </div>
            <div className="row">
              <button className="btn" type="button" onClick={() => { void navigator.clipboard.writeText(`Assunto: ${assunto}\n\n${corpo}`) }}>Copiar texto</button>
              <a className="btn secondary" href={`mailto:${atual.solicitanteEmail}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`}>Abrir no e-mail</a>
              <button className="btn secondary" type="button" onClick={() => {
                atualizarSolicitacao(atual.id, {}, {
                  id: crypto.randomUUID(),
                  quando: new Date().toISOString(),
                  quemId: sessao.id,
                  quemNome: sessao.nome,
                  acao: 'Informativo',
                  detalhe: `${modelo.nome} marcado como enviado`,
                })
              }}>Marcar como enviado</button>
            </div>
            {(modelo.id === 'mod-limpeza' || modelo.nome.includes('Limpeza')) && (
              <button className="btn secondary" type="button" onClick={() => atualizarSolicitacao(atual.id, {
                precisaLimpeza: true,
                limpezaSolicitada: true,
                limpezaSolicitadaEm: new Date().toISOString(),
              }, { id: crypto.randomUUID(), quando: new Date().toISOString(), quemId: sessao.id, quemNome: sessao.nome, acao: 'Limpeza', detalhe: 'Limpeza marcada como solicitada a partir do informativo' })}>Marcar limpeza como solicitada</button>
            )}
            {(modelo.id === 'mod-mobiliario' || modelo.nome.includes('Mobiliário')) && (
              <button className="btn secondary" type="button" onClick={() => atualizarSolicitacao(atual.id, {
                precisaMobiliario: true,
                mobiliarioSolicitado: true,
                mobiliarioSolicitadoEm: new Date().toISOString(),
              }, { id: crypto.randomUUID(), quando: new Date().toISOString(), quemId: sessao.id, quemNome: sessao.nome, acao: 'Mobiliário', detalhe: 'Mobiliário marcado como solicitado a partir do informativo' })}>Marcar mobiliário como solicitado</button>
            )}
            <p className="muted">O e-mail nunca é disparado automaticamente. Copie o texto ou abra o cliente de e-mail.</p>
          </div>
        )}

        <div style={{ marginTop: 24 }}>
          <h3>Histórico</h3>
          {atual.historico.slice().reverse().map((h) => (
            <p key={h.id} className="muted">{h.quando.slice(0, 16).replace('T', ' ')} · {h.quemNome} · {h.acao} — {h.detalhe}</p>
          ))}
        </div>
      </aside>
      {duplicidadeAberta && duplicata && (
        <DuplicidadeModal evento={atual} outro={duplicata} onClose={() => setDuplicidadeAberta(false)} />
      )}
    </>
  )
}

function EmailGestaoAcademicaBloco({ evento }: { evento: Solicitacao }) {
  const email = montarEmailGestaoAcademica(evento)
  const [copiado, setCopiado] = useState(false)
  return (
    <div className="card stack" data-testid="email-gestao-academica">
      <strong>E-mail para Gerência Acadêmica Administrativa</strong>
      <p className="muted">Para: {email.para}. O envio não é automático.</p>
      <div><strong>Assunto</strong><div data-testid="email-ga-assunto">{email.assunto}</div></div>
      <pre className="muted" style={{ whiteSpace: 'pre-wrap', margin: 0 }} data-testid="email-ga-corpo">{email.corpo}</pre>
      <div className="row">
        <button className="btn" type="button" data-testid="copiar-email-ga" onClick={() => { void navigator.clipboard.writeText(`Assunto: ${email.assunto}\n\n${email.corpo}`); setCopiado(true) }}>Copiar texto</button>
        <a className="btn secondary" data-testid="mailto-email-ga" href={email.mailto}>mailto:gacad-adm@unisinos.br</a>
      </div>
      {copiado && <span className="muted">Texto copiado.</span>}
    </div>
  )
}
