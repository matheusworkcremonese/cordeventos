import { useEffect, useMemo, useState } from 'react'
import { IntakeField } from '../components/IntakeField'
import {
  AVISO_ABERTURA,
  DRAFT_KEY,
  INTAKE_STEPS,
  LINK_POSTOS_AULA,
  camposVisiveis,
  etapasVisiveis,
  PROMOCAO_INTERNA,
} from '../config/intakeSchema'
import {
  contextoAprovacao,
  etapaAnterior,
  foraDoPrazo,
  linhasCorpoDocente,
  linhasProgramacao,
  montarSolicitacao,
  proximaEtapa,
  validarEnvio,
  validarEtapa,
} from '../lib/intakeFlow'
import { proximoProtocolo, salvarSolicitacao } from '../services/store'
import { useSessao } from '../hooks/useStore'
import type { IntakeAnswers, IntakeValue, Solicitacao } from '../types'

function loadDraft(): IntakeAnswers {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') as IntakeAnswers
  } catch {
    return {}
  }
}

export function SolicitarPage() {
  const sessao = useSessao()
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1)
  const [answers, setAnswers] = useState<IntakeAnswers>(() => ({
    solicitanteNome: sessao.papel === 'solicitante' ? sessao.nome : '',
    solicitanteEmail: sessao.papel === 'solicitante' ? sessao.email : '',
    ...loadDraft(),
  }))
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState<Solicitacao | null>(null)

  const contexto = useMemo(() => contextoAprovacao(answers), [answers])
  const aula = answers.tipoFormulario === 'Atividade de Aula'
  const etapas = etapasVisiveis(answers)
  const visiveis = camposVisiveis(contexto, step).filter((field) => !aula || ['campus', 'localOficial', 'localOutro', 'tipoFormulario'].includes(field.id))
  const indice = Math.max(etapas.indexOf(step), 0)

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(answers))
  }, [answers])

  useEffect(() => {
    if (sessao.papel !== 'solicitante') return
    setAnswers((prev) => {
      const nome = prev.solicitanteNome || sessao.nome
      const email = prev.solicitanteEmail || sessao.email
      if (nome === prev.solicitanteNome && email === prev.solicitanteEmail) return prev
      return { ...prev, solicitanteNome: nome, solicitanteEmail: email }
    })
  }, [sessao.papel, sessao.nome, sessao.email])

  useEffect(() => {
    if (!etapas.includes(step)) setStep(etapas[etapas.length - 1] ?? 1)
  }, [etapas, step])

  function setField(id: string, value: IntakeValue) {
    setAnswers((prev) => {
      const next = { ...prev, [id]: value }
      if (id === 'formato' && value === 'Online') {
        next.campus = 'Online'
        next.localOficial = ''
      }
      if (id === 'formato' && value !== 'Online' && prev.campus === 'Online') next.campus = ''
      if (id === 'campus') next.localOficial = ''
      if (id === 'promocao' && !PROMOCAO_INTERNA.includes(String(value))) next.criarSite = 'Não'
      return next
    })
  }

  function enviar() {
    const sol = montarSolicitacao(answers, sessao, proximoProtocolo())
    const falha = validarEnvio(sol)
    if (falha) { setErro(falha); return }
    salvarSolicitacao(sol)
    localStorage.removeItem(DRAFT_KEY)
    setEnviado(sol)
  }

  async function baixar(sol: Solicitacao, qual: 'resumo' | 'programacao' | 'docente') {
    const excel = await import('../services/excelExport')
    if (qual === 'resumo') await excel.baixarPlanilhaGestaoAcademica(sol)
    if (qual === 'programacao') await excel.baixarProgramacaoEvento(sol)
    if (qual === 'docente') await excel.baixarCorpoDocente(sol)
  }

  if (enviado) {
    return (
      <div className="card stack">
        <h2>Pedido recebido</h2>
        <p>Protocolo <strong>{enviado.protocolo}</strong>. A produção fará a triagem e você acompanha a etapa em Meus pedidos.</p>
        {enviado.respostas.enviarEmailConfirmacao ? <p className="muted">A confirmação fica registrada no protocolo {enviado.protocolo}.</p> : null}
        <div className="row">
          <button className="btn secondary" type="button" onClick={() => { void baixar(enviado, 'resumo') }}>Baixar resumo .xlsx</button>
          {linhasProgramacao(enviado.respostas.programacaoLinhas).length > 0 && (
            <button className="btn secondary" type="button" onClick={() => { void baixar(enviado, 'programacao') }}>Baixar programação .xlsx</button>
          )}
          {linhasCorpoDocente(enviado.respostas.corpoDocenteLinhas).length > 0 && (
            <button className="btn secondary" type="button" onClick={() => { void baixar(enviado, 'docente') }}>Baixar corpo docente .xlsx</button>
          )}
        </div>
        <button className="btn" type="button" onClick={() => { setEnviado(null); setAnswers({}); setStep(1) }}>Nova solicitação</button>
      </div>
    )
  }

  const rascunho = montarSolicitacao(answers, sessao, 'RASCUNHO')
  let secao = ''

  return (
    <div className="stack">
      <div className="notice">
        <strong>{AVISO_ABERTURA.titulo}</strong>
        <div>{AVISO_ABERTURA.texto}</div>
        <div>{AVISO_ABERTURA.sl}</div>
        <div>{AVISO_ABERTURA.poa}</div>
      </div>

      <div className="steps">
        {etapas.map((id, i) => {
          const meta = INTAKE_STEPS.find((item) => item.id === id)!
          return (
            <div key={id} className={`step ${id === step ? 'active' : ''}`}>
              <small>Etapa {i + 1} de {etapas.length}</small>
              <div><strong>{meta.title}</strong></div>
              <small>{meta.subtitle}</small>
            </div>
          )
        })}
      </div>

      <div className="card grid-2">
        {visiveis.map((field) => {
          const titulo = field.section && field.section !== secao ? field.section : ''
          if (field.section) secao = field.section
          return (
            <div key={field.id} style={{ display: 'contents' }}>
              {titulo && <h3 className="intake-section">{titulo}</h3>}
              <IntakeField field={field} value={answers[field.id]} answers={answers} onChange={setField} />
            </div>
          )
        })}
        {step === 3 && foraDoPrazo(String(answers.data || '')) && (
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>
              <input type="checkbox" checked={Boolean(answers.cienteForaPrazo)} onChange={(e) => setField('cienteForaPrazo', e.target.checked)} /> Estou ciente de que o pedido está com menos de 10 dias
            </span>
          </label>
        )}
      </div>

      {aula && step === 1 && (
        <div className="notice" data-testid="aviso-atividade-aula">
          <strong>Atividade de Aula é solicitada diretamente aos Postos</strong>
          <p>Atividades de aula não seguem o fluxo de Eventos. Abra o formulário dos Postos em uma nova aba. Se escolheu por engano, volte e selecione outro tipo.</p>
          <div className="row">
            <a className="btn" data-testid="link-postos-aula" href={LINK_POSTOS_AULA} target="_blank" rel="noreferrer">Abrir formulário dos Postos</a>
            <button className="btn secondary" type="button" data-testid="voltar-tipo-aula" onClick={() => setField('tipoFormulario', '')}>Voltar e escolher outro tipo</button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="card stack">
          <strong>Resumo</strong>
          <div className="resumo-list">
            <span>Evento</span><span>{String(answers.nomeEvento || '—')}</span>
            <span>Quando</span><span>{String(answers.data || '—')} · {String(answers.horaInicio || '—')} às {String(answers.horaFim || '—')}</span>
            <span>Onde</span><span>{String(answers.campus || '—')} · {rascunho.localNome}</span>
            <span>Promoção</span><span>{String(answers.promocao || '—')}</span>
            <span>Site</span><span>{answers.criarSite === 'Sim' ? 'Sim' : 'Não'}</span>
          </div>
          <div className="row">
            <button className="btn secondary" type="button" onClick={() => { void baixar(rascunho, 'resumo') }}>Baixar resumo .xlsx</button>
            {linhasProgramacao(answers.programacaoLinhas).some((linha) => linha.nome) && (
              <button className="btn secondary" type="button" onClick={() => { void baixar(rascunho, 'programacao') }}>Baixar programação .xlsx</button>
            )}
            {linhasCorpoDocente(answers.corpoDocenteLinhas).some((linha) => linha.nome) && (
              <button className="btn secondary" type="button" onClick={() => { void baixar(rascunho, 'docente') }}>Baixar corpo docente .xlsx</button>
            )}
          </div>
        </div>
      )}

      {erro && <div className="badge red">{erro}</div>}

      <div className="row">
        <button className="btn secondary" type="button" disabled={indice === 0} onClick={() => { setErro(''); setStep(etapaAnterior(step, answers)) }}>Voltar</button>
        {step !== 5 ? (
          <button className="btn" type="button" disabled={aula} onClick={() => {
            if (aula) { setErro('Atividade de Aula é solicitada diretamente aos Postos.'); return }
            const falha = validarEtapa(step, answers)
            if (falha) { setErro(falha); return }
            setErro('')
            setStep(proximaEtapa(step, answers))
          }}>Continuar</button>
        ) : (
          <button className="btn" type="button" onClick={() => {
            const falha = validarEtapa(5, answers)
            if (falha) { setErro(falha); return }
            enviar()
          }}>Enviar solicitação</button>
        )}
        <span className="muted">Rascunho salvo automaticamente neste dispositivo.</span>
      </div>
    </div>
  )
}
