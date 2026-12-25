import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ZonaPolegar } from '../components/ZonaPolegar'
import { useChecklist } from '../hooks/useChecklist'
import { useAppState, useSessao } from '../hooks/useStore'
import { dataReferenciaMobile } from '../lib/agendaPessoal'
import { campusPadraoDaPessoa, eventoNoCampus, type FiltroCampus } from '../lib/campusPreferencia'
import { contagemChecklistEvento, eventosDaSemana, pessoaEscaladaNoEvento } from '../lib/checklistEvento'
import { formatDateBR } from '../lib/dates'
import { solicitacoesVisiveis } from '../lib/permissions'
import { STATUS_LABEL, type Solicitacao } from '../types'

export function EventosMobilePage() {
  const state = useAppState()
  const sessao = useSessao()
  const navigate = useNavigate()
  const checklist = useChecklist()
  const referencia = dataReferenciaMobile(state.escala)
  const [campus, setCampus] = useState<FiltroCampus>(() => campusPadraoDaPessoa(sessao))
  const visiveis = solicitacoesVisiveis(sessao, state.solicitacoes)
  const escalados = useMemo(
    () => visiveis.filter((evento) => evento.status !== 'cancelado' && pessoaEscaladaNoEvento(sessao, evento))
      .sort((a, b) => `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`)),
    [visiveis, sessao],
  )
  const semana = useMemo(
    () => eventosDaSemana(visiveis, referencia).filter((evento) => eventoNoCampus(evento, campus))
      .sort((a, b) => `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`)),
    [visiveis, referencia, campus],
  )

  const pilulas = (
    <div className="abas-polegar" data-testid="pilulas-campus-eventos">
      {([['SL', 'SL'], ['POA', 'POA'], ['', 'Todos']] as const).map(([id, label]) => (
        <button key={label} className={`btn ${campus === id ? '' : 'secondary'}`} type="button" data-testid={`campus-eventos-${label}`} onClick={() => setCampus(id)}>{label}</button>
      ))}
    </div>
  )

  return (
    <div className="stack tela-mobile-polegar" data-testid="eventos-mobile">
      <div className="controles-topo-desktop">{pilulas}</div>
      <section className="stack" data-testid="eventos-escalados">
        <h2>Em destaque: Eventos em que você está escalado(a)</h2>
        {!escalados.length && <p className="muted">Você ainda não está escalado(a) em eventos.</p>}
        {escalados.map((evento) => <CardEvento key={evento.id} evento={evento} checklist={checklist} onAbrir={() => navigate(`/evento/${evento.id}`)} />)}
      </section>
      <section className="stack" data-testid="eventos-semana">
        <h2>Eventos da semana</h2>
        {!semana.length && <p className="muted">Nenhum evento nesta semana para o campus escolhido.</p>}
        {semana.map((evento) => <CardEvento key={evento.id} evento={evento} checklist={checklist} onAbrir={() => navigate(`/evento/${evento.id}`)} />)}
      </section>
      <ZonaPolegar>{pilulas}</ZonaPolegar>
    </div>
  )
}

function CardEvento({ evento, checklist, onAbrir }: { evento: Solicitacao; checklist: ReturnType<typeof useChecklist>; onAbrir: () => void }) {
  const contagem = contagemChecklistEvento(checklist, evento.id)
  return (
    <button className="card cell-btn evento-card-mobile" type="button" data-testid={`evento-card-${evento.id}`} onClick={onAbrir}>
      <strong>{formatDateBR(evento.data)} · {evento.horaInicio}–{evento.horaFim}</strong>
      <div>{evento.nomeEvento}</div>
      <div className="muted">{evento.localNome} · {evento.campus}</div>
      <div className="row">
        <span className="badge">{STATUS_LABEL[evento.status]}</span>
        {contagem.total > 0 && <span className="badge" data-testid={`checklist-contador-${evento.id}`}>Checklist {contagem.concluidos}/{contagem.total}</span>}
      </div>
    </button>
  )
}
