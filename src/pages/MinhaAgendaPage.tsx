import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ZonaPolegar } from '../components/ZonaPolegar'
import { useAppState, useSessao } from '../hooks/useStore'
import { dataReferenciaMobile, diasDaSemana, resumoDiaPessoa } from '../lib/agendaPessoal'
import { addDays, formatDateBR, MESES, monthMatrix, weekdayShort } from '../lib/dates'
import { rotuloBlocosHorario } from '../lib/escalaHorario'
import { STATUS_LABEL } from '../types'

type Vista = 'dia' | 'semana' | 'mes'

export function MinhaAgendaPage() {
  const state = useAppState()
  const sessao = useSessao()
  const navigate = useNavigate()
  const referencia = dataReferenciaMobile(state.escala)
  const [cursor, setCursor] = useState(referencia)
  const [vista, setVista] = useState<Vista>('dia')
  const dia = useMemo(() => resumoDiaPessoa(sessao, cursor, state.escala, state.solicitacoes), [sessao, cursor, state])
  const semana = diasDaSemana(cursor)
  const ano = Number(cursor.slice(0, 4))
  const mes = Number(cursor.slice(5, 7)) - 1

  function passo(delta: number) {
    if (vista === 'mes') {
      const data = new Date(ano, mes + delta, 1)
      setCursor(`${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-01`)
      return
    }
    setCursor(addDays(cursor, vista === 'semana' ? delta * 7 : delta))
  }

  const controlesVista = (
    <div className="abas-polegar" data-testid="abas-minha-agenda">
      {([['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']] as const).map(([id, label]) => (
        <button key={id} className={`btn ${vista === id ? '' : 'secondary'}`} type="button" data-testid={`vista-${id}`} onClick={() => setVista(id)}>{label}</button>
      ))}
    </div>
  )
  const controlesDia = (
    <div className="abas-polegar" data-testid="nav-dia-agenda">
      <button className="btn secondary" type="button" onClick={() => passo(-1)}>Anterior</button>
      <button className="btn" type="button" data-testid="agenda-hoje" onClick={() => setCursor(referencia)}>Hoje</button>
      <button className="btn secondary" type="button" onClick={() => passo(1)}>Próximo</button>
    </div>
  )

  return (
    <div className="stack tela-mobile-polegar" data-testid="minha-agenda">
      <div className="controles-topo-desktop">
        {controlesVista}
        {controlesDia}
      </div>

      {vista === 'dia' && (
        <div className="stack" data-testid="minha-agenda-dia">
          <div className="card stack">
            <h2>{formatDateBR(cursor)} · {weekdayShort(cursor)}</h2>
            {dia.status === 'trabalho' ? (
              <>
                <p>Turno: <strong>{rotuloBlocosHorario(dia.registro)}</strong></p>
                <p className="muted">Intervalo {dia.registro.intervaloMin ?? sessao.horarioPadrao.intervaloMin} min</p>
                {dia.registro.abrirLocal && <p className="abrir-local">Abertura: {dia.registro.localNome || 'local do dia'}</p>}
                {!dia.registro.abrirLocal && dia.registro.localNome && <p className="muted">Local: {dia.registro.localNome}</p>}
              </>
            ) : (
              <p><strong>{dia.status === 'folga' ? 'Folga' : dia.status === 'compensacao' ? 'Compensação' : 'Ausência'}</strong></p>
            )}
          </div>
          <h2>Compromissos do dia</h2>
          {!dia.eventos.length && <p className="muted">Nenhum evento escalado para você neste dia.</p>}
          {dia.eventos.map((evento) => (
            <button key={evento.id} className="card cell-btn" type="button" onClick={() => navigate(`/evento/${evento.id}`)}>
              <strong>{evento.horaInicio} · {evento.nomeEvento}</strong>
              <div className="muted">{evento.localNome} · {STATUS_LABEL[evento.status]}</div>
            </button>
          ))}
        </div>
      )}

      {vista === 'semana' && (
        <div className="stack" data-testid="minha-agenda-semana">
          {semana.map((data) => {
            const resumo = resumoDiaPessoa(sessao, data, state.escala, state.solicitacoes)
            return (
              <button key={data} className="card cell-btn" type="button" onClick={() => { setCursor(data); setVista('dia') }}>
                <strong>{weekdayShort(data)} {formatDateBR(data)}</strong>
                <div>{resumo.status === 'trabalho' ? rotuloBlocosHorario(resumo.registro) : resumo.status === 'folga' ? 'Folga' : 'Sem turno'}</div>
                <div className="muted">{resumo.eventos.length ? resumo.eventos.map((evento) => evento.nomeEvento).join(' · ') : 'Sem compromisso escalado'}</div>
              </button>
            )
          })}
        </div>
      )}

      {vista === 'mes' && (
        <div data-testid="minha-agenda-mes">
          <h2>{MESES[mes]} {ano}</h2>
          <div className="cal-grid mes-pessoa">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((nome) => <div key={nome} className="cal-head">{nome}</div>)}
            {monthMatrix(ano, mes).map((data) => {
              const resumo = resumoDiaPessoa(sessao, data, state.escala, state.solicitacoes)
              const fora = data.slice(5, 7) !== String(mes + 1).padStart(2, '0')
              return (
                <button
                  key={data}
                  type="button"
                  className={`cal-cell mes-dia ${fora ? 'out' : ''} ${resumo.status === 'trabalho' ? 'tem-turno' : 'tem-folga'} ${resumo.eventos.length ? 'tem-evento' : ''}`}
                  onClick={() => { setCursor(data); setVista('dia') }}
                >
                  <strong>{data.slice(8)}</strong>
                  {resumo.eventos.length > 0 && <span className="ponto-evento" />}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <ZonaPolegar>
        {controlesVista}
        {controlesDia}
      </ZonaPolegar>
    </div>
  )
}
