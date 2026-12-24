import { useEffect, useMemo, useState } from 'react'
import { DRAFT_KEY, INTAKE_FIELDS, INTAKE_STEPS, fieldVisible, type IntakeField } from '../config/intakeSchema'
import { catalogs, localPorId } from '../data/catalogs'
import { recomendarSalas } from '../lib/conflicts'
import { diffDays, todayISO } from '../lib/dates'
import { defaultsAtencao, regraAprovacao, solicitanteInformaCentroCusto, validarCentroCustoSolicitante } from '../lib/workflow'
import { proximoProtocolo, salvarSolicitacao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import type { Campus, Formato, IntakeAnswers, Solicitacao } from '../types'

function loadDraft(): IntakeAnswers {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') as IntakeAnswers
  } catch {
    return {}
  }
}

export function SolicitarPage() {
  const sessao = useSessao()
  const state = useAppState()
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1)
  const [answers, setAnswers] = useState<IntakeAnswers>(() => ({
    solicitanteNome: sessao.papel === 'solicitante' ? sessao.nome : '',
    solicitanteEmail: sessao.papel === 'solicitante' ? sessao.email : '',
    ...loadDraft(),
  }))
  const [erro, setErro] = useState('')
  const [protocolo, setProtocolo] = useState('')

  const tipo = String(answers.tipo ?? '')
  const aprovacao = answers.ehFormatura ? 'gestao_academica' : (tipo ? regraAprovacao(tipo) : '')
  const visiveis = INTAKE_FIELDS.filter((f) => f.step === step && fieldVisible(f, { ...answers, tipoAprovacao: aprovacao }))

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(answers))
  }, [answers])

  const recs = useMemo(() => {
    if (!answers.campus || !answers.data || !answers.horaInicio || !answers.horaFim) return null
    return recomendarSalas({
      campus: String(answers.campus),
      publico: Number(answers.publicoEstimado || 0),
      data: String(answers.data),
      horaInicio: String(answers.horaInicio),
      horaFim: String(answers.horaFim),
      montagemInicio: answers.montagemInicio ? String(answers.montagemInicio) : undefined,
      desmontagem: answers.desmontagem ? String(answers.desmontagem) : undefined,
      locais: catalogs.locais,
      existentes: state.solicitacoes,
      bufferMontagemMin: state.bufferMontagemMin,
      bufferDesmontagemMin: state.bufferDesmontagemMin,
    })
  }, [answers, state])

  function setField(id: string, value: string | number | boolean) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
  }

  function validarEtapa(): string | null {
    for (const field of visiveis) {
      if (!field.required) continue
      const v = answers[field.id]
      if (field.type === 'checkbox') {
        if (!v) return `Marque: ${field.label}`
      } else if (v === undefined || v === '') {
        return `Preencha: ${field.label}`
      }
    }
    if (step === 3 && answers.data && diffDays(todayISO(), String(answers.data)) < 15 && !answers.cienteForaPrazo) {
      return 'A data está com menos de 15 dias. Marque a ciência para continuar.'
    }
    return null
  }

  function enviar() {
    const local = localPorId(String(answers.localId || ''))
    const att = defaultsAtencao(tipo, Boolean(answers.ehFormatura))
    const sol: Solicitacao = {
      id: crypto.randomUUID(),
      protocolo: proximoProtocolo(),
      status: 'solicitado',
      tipo,
      nomeEvento: String(answers.nomeEvento || ''),
      campus: (answers.campus as Campus) || 'SL',
      data: String(answers.data || ''),
      horaInicio: String(answers.horaInicio || ''),
      horaFim: String(answers.horaFim || ''),
      montagemInicio: answers.montagemInicio ? String(answers.montagemInicio) : undefined,
      desmontagem: answers.desmontagem ? String(answers.desmontagem) : undefined,
      localId: local?.id ?? 'loc-001',
      localNome: local?.nome ?? String(answers.localOutro || 'A definir'),
      publicoEstimado: Number(answers.publicoEstimado || 0),
      formato: (answers.formato as Formato) || 'Presencial',
      solicitanteId: sessao.papel === 'solicitante' ? sessao.id : 'eq-sol',
      solicitanteNome: String(answers.solicitanteNome || sessao.nome),
      solicitanteEmail: String(answers.solicitanteEmail || sessao.email),
      unidade: String(answers.unidade || ''),
      cursoArea: String(answers.cursoArea || ''),
      centroCusto: answers.centroCusto ? String(answers.centroCusto) : undefined,
      aprovadorCustoNome: answers.aprovadorCustoNome ? String(answers.aprovadorCustoNome) : undefined,
      aprovadorCustoSetor: answers.aprovadorCustoSetor ? String(answers.aprovadorCustoSetor) : undefined,
      aprovadorCustoEmail: answers.aprovadorCustoEmail ? String(answers.aprovadorCustoEmail) : undefined,
      nivelAtencao: att.nivelAtencaoPadrao,
      janelaAntes: att.janelaAntesPadrao,
      janelaDepois: att.janelaDepoisPadrao,
      equipeExecucaoIds: [],
      precisaLimpeza: Boolean(answers.precisaLimpeza),
      limpezaSolicitada: false,
      precisaMobiliario: Boolean(answers.precisaMobiliario),
      mobiliarioSolicitado: false,
      ehFormatura: Boolean(answers.ehFormatura),
      temInscricao: Boolean(answers.inscricao),
      aberturaPortas: answers.aberturaPortas ? String(answers.aberturaPortas) : undefined,
      nivelAcompanhamento: answers.acompanhamento ? String(answers.acompanhamento) : undefined,
      respostas: answers,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      historico: [{
        id: crypto.randomUUID(),
        quando: new Date().toISOString(),
        quemId: sessao.id,
        quemNome: sessao.nome,
        acao: 'Solicitado',
        detalhe: 'Pedido enviado pelo assistente',
      }],
    }
    if (solicitanteInformaCentroCusto(tipo) && !answers.ehFormatura) {
      const v = validarCentroCustoSolicitante(sol)
      if (v) { setErro(v); return }
    }
    salvarSolicitacao(sol)
    localStorage.removeItem(DRAFT_KEY)
    setProtocolo(sol.protocolo)
  }

  if (protocolo) {
    return (
      <div className="card stack">
        <h2>Pedido recebido</h2>
        <p>Protocolo <strong>{protocolo}</strong>. A produção fará a triagem e você acompanha a etapa em Meus pedidos.</p>
        <button className="btn" type="button" onClick={() => { setProtocolo(''); setAnswers({}); setStep(1) }}>Nova solicitação</button>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="steps">
        {INTAKE_STEPS.map((s) => (
          <div key={s.id} className={`step ${s.id === step ? 'active' : ''}`}>
            <small>Etapa {s.id} de 5</small>
            <div><strong>{s.title}</strong></div>
            <small>{s.subtitle}</small>
          </div>
        ))}
      </div>

      {tipo && step === 1 && (
        <div className="card">
          {aprovacao === 'gestao_academica' || answers.ehFormatura
            ? 'Este tipo passa pela Gestão Acadêmica. O Centro de Custo será registrado na aprovação, com Excel padrão para o e-mail.'
            : 'Neste tipo, informe o Centro de Custo e quem aprova esse custo ainda na solicitação.'}
        </div>
      )}

      <div className="card grid-2">
        {visiveis.map((field) => (
          <Field key={field.id} field={field} value={answers[field.id]} onChange={setField} recs={recs} />
        ))}
      </div>

      {step === 3 && recs && (
        <div className="card">
          <strong>Salas sugeridas</strong>
          <p className="muted">Filtradas por campus, capacidade e conflito com buffer de {state.bufferMontagemMin}/{state.bufferDesmontagemMin} min.</p>
          <div className="row">
            {recs.livres.slice(0, 8).map((l) => (
              <button key={l.id} className="btn secondary" type="button" onClick={() => setField('localId', l.id)}>
                {l.nome} · {l.capacidade} lug.
              </button>
            ))}
          </div>
        </div>
      )}

      {erro && <div className="badge red">{erro}</div>}

      <div className="row">
        <button className="btn secondary" type="button" disabled={step === 1} onClick={() => { setErro(''); setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5) }}>Voltar</button>
        {step < 5 ? (
          <button className="btn" type="button" onClick={() => {
            const v = validarEtapa()
            if (v) { setErro(v); return }
            setErro('')
            setStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5)
          }}>Continuar</button>
        ) : (
          <button className="btn" type="button" onClick={() => {
            const v = validarEtapa()
            if (v) { setErro(v); return }
            enviar()
          }}>Enviar solicitação</button>
        )}
        <span className="muted">Rascunho salvo automaticamente neste dispositivo.</span>
      </div>
    </div>
  )
}

function Field({
  field, value, onChange, recs,
}: {
  field: IntakeField
  value: unknown
  onChange: (id: string, value: string | number | boolean) => void
  recs: ReturnType<typeof recomendarSalas> | null
}) {
  const options = field.optionsFrom === 'locais'
    ? (recs?.livres.length ? recs.livres : catalogs.locais.filter((l) => l.ativo)).slice(0, 80).map((l) => ({ value: l.id, label: `${l.nome} (${l.campus}, ${l.capacidade})` }))
    : field.options

  if (field.type === 'checkbox') {
    return (
      <label className="field" style={{ gridColumn: '1 / -1' }}>
        <span>
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(field.id, e.target.checked)} /> {field.label}
        </span>
        {field.help && <span className="help">{field.help}</span>}
      </label>
    )
  }

  return (
    <div className="field" style={field.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>
      <label htmlFor={field.id}>{field.label}{field.required ? ' *' : ''}</label>
      {field.type === 'textarea' ? (
        <textarea id={field.id} rows={3} value={String(value ?? '')} onChange={(e) => onChange(field.id, e.target.value)} />
      ) : field.type === 'select' ? (
        <select id={field.id} value={String(value ?? '')} onChange={(e) => onChange(field.id, e.target.value)}>
          <option value="">Selecione</option>
          {options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input
          id={field.id}
          type={field.type}
          value={String(value ?? '')}
          placeholder={field.placeholder}
          onChange={(e) => onChange(field.id, field.type === 'number' ? Number(e.target.value) : e.target.value)}
        />
      )}
      {field.help && <span className="help">{field.help}</span>}
    </div>
  )
}
