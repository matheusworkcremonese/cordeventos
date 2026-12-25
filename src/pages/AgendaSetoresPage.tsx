import { useMemo, useState } from 'react'
import { feriadoEm } from '../data/catalogs'
import { agendaParaSetores, filtrarAgendaSetores, type EventoSetor } from '../lib/agendaSetores'
import { addDays, formatDateBR, MESES, monthMatrix, startOfWeekMonday, weekdayShort } from '../lib/dates'
import { useAppState } from '../hooks/useStore'
import { FiltrosRecolhiveis } from '../components/FiltrosRecolhiveis'

type Vista = 'mensal' | 'semanal' | 'diaria'

export function AgendaSetoresPage() {
  const state = useAppState()
  const [vista, setVista] = useState<Vista>('mensal')
  const [cursor, setCursor] = useState('2027-08-18')
  const [campus, setCampus] = useState('')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<EventoSetor | null>(null)

  const eventos = useMemo(
    () => filtrarAgendaSetores(agendaParaSetores(state.solicitacoes), { campus, busca }),
    [state.solicitacoes, campus, busca],
  )
  const year = Number(cursor.slice(0, 4))
  const month = Number(cursor.slice(5, 7)) - 1
  const semana = startOfWeekMonday(cursor)
  const diasSemana = Array.from({ length: 7 }, (_, i) => addDays(semana, i))

  function doDia(dia: string) {
    return eventos.filter((evento) => evento.data === dia)
  }

  return (
    <div className="stack" data-testid="agenda-setores">
      <p className="muted">Agenda somente leitura para setores parceiros. Sem edição, custos ou dados internos da equipe.</p>
      <div className="row">
        <button className={`btn ${vista === 'mensal' ? '' : 'secondary'}`} type="button" onClick={() => setVista('mensal')}>Mensal</button>
        <button className={`btn ${vista === 'semanal' ? '' : 'secondary'}`} type="button" onClick={() => setVista('semanal')}>Semanal</button>
        <button className={`btn ${vista === 'diaria' ? '' : 'secondary'}`} type="button" onClick={() => setVista('diaria')}>Diária</button>
        <input type="date" value={cursor} onChange={(e) => setCursor(e.target.value)} />
      </div>
      <FiltrosRecolhiveis>
        <select value={campus} onChange={(e) => setCampus(e.target.value)}>
          <option value="">Campus</option>
          <option value="SL">SL</option>
          <option value="POA">POA</option>
        </select>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar evento ou local" />
      </FiltrosRecolhiveis>

      {vista === 'mensal' && (
        <div>
          <h2 style={{ marginBottom: 12 }}>{MESES[month]} {year}</h2>
          <div className="cal-grid grade-calendario">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => <div key={d} className="cal-head cabecalho-datas">{d}</div>)}
            {monthMatrix(year, month).map((dia) => {
              const feriado = feriadoEm(dia, campus === 'SL' || campus === 'POA' ? campus : '')
              return (
                <div key={dia} className={`cal-cell ${dia.slice(5, 7) !== String(month + 1).padStart(2, '0') ? 'out' : ''} ${feriado ? 'holiday' : ''}`}>
                  <strong>{dia.slice(8)}</strong>
                  {doDia(dia).slice(0, 3).map((evento) => (
                    <button key={evento.id} className="event-chip" type="button" onClick={() => setAberto(evento)}>
                      {evento.horarioEvento.slice(0, 5)} {evento.titulo}
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {vista === 'semanal' && [...new Set(diasSemana.flatMap((d) => doDia(d).map((e) => e.local)))].length === 0 && (
        <p className="muted">Nenhum evento público nesta semana.</p>
      )}

      {vista === 'semanal' && (
        <div className="week-grid grade-calendario agenda-semana">
          <div className="week-head cabecalho-datas">Local</div>
          {diasSemana.map((d) => <div key={d} className="week-head cabecalho-datas">{weekdayShort(d)} {d.slice(8)}</div>)}
          {[...new Set(diasSemana.flatMap((d) => doDia(d).map((e) => e.local)))].map((local) => (
            <div key={local} style={{ display: 'contents' }}>
              <div className="week-name">{local}</div>
              {diasSemana.map((d) => {
                const items = doDia(d).filter((e) => e.local === local)
                return (
                  <div key={d} className="week-cell">
                    {items.length ? items.map((evento) => (
                      <button key={evento.id} className="event-chip" type="button" onClick={() => setAberto(evento)}>{evento.horarioEvento.slice(0, 5)} {evento.titulo}</button>
                    )) : <span className="muted">Livre</span>}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {vista === 'diaria' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Horário</th><th>Evento</th><th>Campus</th><th>Local</th><th>Público</th><th>Apoio</th><th>Status</th></tr>
            </thead>
            <tbody>
              {doDia(cursor).length === 0 && (
                <tr><td colSpan={7} className="muted">Nenhum evento público neste dia.</td></tr>
              )}
              {doDia(cursor).map((evento) => (
                <tr key={evento.id} className="clickable" onClick={() => setAberto(evento)}>
                  <td>{evento.abertura !== '—' ? `abre ${evento.abertura} · ` : ''}{evento.horarioEvento}{evento.montagem !== '—' ? ` · mont. ${evento.montagem}` : ''}</td>
                  <td>{evento.titulo}</td>
                  <td>{evento.campus}</td>
                  <td>{evento.local}</td>
                  <td>{evento.publicoPrevisto}</td>
                  <td>{[evento.limpeza ? 'Limpeza' : '', evento.mobiliario ? 'Mobiliário' : '', evento.coffee ? 'Coffee' : ''].filter(Boolean).join(' · ') || '—'}</td>
                  <td><span className="badge">{evento.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ padding: 12 }}>{formatDateBR(cursor)}</p>
        </div>
      )}

      {aberto && (
        <>
          <div className="drawer-backdrop" onClick={() => setAberto(null)} />
          <aside className="drawer stack" data-testid="evento-setor">
            <h2>{aberto.titulo}</h2>
            <div>{formatDateBR(aberto.data)} · {aberto.horarioEvento}</div>
            <div>Abertura {aberto.abertura} · Montagem {aberto.montagem}</div>
            <div>{aberto.campus} · {aberto.local}</div>
            <div>{aberto.formato} · {aberto.publicoPrevisto} pessoas</div>
            <div>Limpeza: {aberto.limpeza ? 'Sim' : 'Não'} · Mobiliário: {aberto.mobiliario ? 'Sim' : 'Não'} · Coffee: {aberto.coffee ? 'Sim' : 'Não'}</div>
            <span className="badge">{aberto.status}</span>
            <button className="btn secondary" type="button" onClick={() => setAberto(null)}>Fechar</button>
          </aside>
        </>
      )}
    </div>
  )
}
