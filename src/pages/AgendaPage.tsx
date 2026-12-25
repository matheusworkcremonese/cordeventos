import { useMemo, useState } from 'react'
import { catalogs, feriadoEm } from '../data/catalogs'
import { detectarConflitosSala } from '../lib/conflicts'
import { addDays, formatDateBR, MESES, monthMatrix, startOfWeekMonday, weekdayShort } from '../lib/dates'
import { eventosDoDia, idEventoPai } from '../lib/jornada'
import { STATUS_LABEL, type Solicitacao } from '../types'
import { useAppState } from '../hooks/useStore'
import { DetailDrawer } from '../components/DetailDrawer'
import { AlertasResumo } from '../components/AlertasResumo'
import { alertasDoEvento } from '../services/alerts'
import { podeCriarEventoDireto } from '../lib/visibilidade'
import { useSessao } from '../hooks/useStore'
import { useNavigate } from 'react-router-dom'
import { eventoNoCampus } from '../lib/campusPreferencia'
import { SeletorCampus } from '../components/SeletorCampus'
import { useCampusPreferido } from '../hooks/useCampusPreferido'
import { FiltrosRecolhiveis } from '../components/FiltrosRecolhiveis'

type Vista = 'mensal' | 'semanal' | 'diaria'

function destaqueStatus(status: Solicitacao['status']) {
  return status === 'cancelado' || status === 'adiado' || status === 'transferido'
}

export function AgendaPage() {
  const state = useAppState()
  const sessao = useSessao()
  const navigate = useNavigate()
  const [vista, setVista] = useState<Vista>('mensal')
  const [cursor, setCursor] = useState('2027-08-18')
  const [campus, setCampus] = useCampusPreferido()
  const [localId, setLocalId] = useState('')
  const [status, setStatus] = useState('')
  const [produtor, setProdutor] = useState('')
  const [atencao, setAtencao] = useState('')
  const [aberto, setAberto] = useState<Solicitacao | null>(null)

  const eventos = useMemo(() => state.solicitacoes.filter((e) => {
    if (!eventoNoCampus(e, campus)) return false
    if (localId && e.localId !== localId) return false
    if (status && e.status !== status) return false
    if (produtor && e.produtorResponsavelId !== produtor) return false
    if (atencao && e.nivelAtencao !== atencao) return false
    return true
  }), [state.solicitacoes, campus, localId, status, produtor, atencao])

  const conflitos = detectarConflitosSala(eventos, state.bufferMontagemMin, state.bufferDesmontagemMin)
  const year = Number(cursor.slice(0, 4))
  const month = Number(cursor.slice(5, 7)) - 1
  const semana = startOfWeekMonday(cursor)
  const diasSemana = Array.from({ length: 7 }, (_, i) => addDays(semana, i))
  const campusFiltro = campus

  function abrir(item: Solicitacao) {
    const pai = state.solicitacoes.find((s) => s.id === idEventoPai(item.id)) ?? item
    setAberto(pai)
  }

  function itensDoDia(dia: string) {
    return eventosDoDia(dia, eventos, { incluirCancelados: true })
  }

  const [linkCopiado, setLinkCopiado] = useState(false)

  async function copiarLinkSetores() {
    const url = `${window.location.origin}${window.location.pathname}#/agenda-setores`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Copie o link da agenda para outros setores', url)
    }
    setLinkCopiado(true)
    window.setTimeout(() => setLinkCopiado(false), 2000)
  }

  return (
    <div className="stack agenda-page">
      <div className="row">
        {podeCriarEventoDireto(sessao) && <button className="btn" type="button" data-testid="novo-evento" onClick={() => navigate('/novo-evento')}>+ Novo Evento</button>}
        <SeletorCampus valor={campus} onChange={setCampus} />
        <button className={`btn ${vista === 'mensal' ? '' : 'secondary'}`} type="button" onClick={() => setVista('mensal')}>Mensal</button>
        <button className={`btn ${vista === 'semanal' ? '' : 'secondary'}`} type="button" onClick={() => setVista('semanal')}>Semanal</button>
        <button className={`btn ${vista === 'diaria' ? '' : 'secondary'}`} type="button" onClick={() => setVista('diaria')}>Diária</button>
        <input type="date" value={cursor} onChange={(e) => setCursor(e.target.value)} />
        <button className="btn secondary" type="button" onClick={() => { void copiarLinkSetores() }}>
          {linkCopiado ? 'Link copiado' : 'Copiar link (Outros Setores)'}
        </button>
      </div>
      <FiltrosRecolhiveis>
        <select value={localId} onChange={(e) => setLocalId(e.target.value)}><option value="">Local</option>{catalogs.locais.slice(0, 80).map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Etapa</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={produtor} onChange={(e) => setProdutor(e.target.value)}><option value="">Produtor responsável</option>{state.pessoas.filter((p) => p.papel === 'produtor').map((p) => <option key={p.id} value={p.id}>{p.apelido}</option>)}</select>
        <select value={atencao} onChange={(e) => setAtencao(e.target.value)}><option value="">Nível de atenção</option><option value="normal">Normal</option><option value="moderada">Moderada</option><option value="alta">Alta</option></select>
      </FiltrosRecolhiveis>
      {conflitos.length > 0 && <div className="badge orange">{conflitos.length} conflito(s) de sala com buffer de montagem/desmontagem</div>}
      <AlertasResumo
        eventos={eventos}
        bufferMontagemMin={state.bufferMontagemMin}
        bufferDesmontagemMin={state.bufferDesmontagemMin}
        pessoas={state.pessoas}
        escala={state.escala}
        onAbrir={setAberto}
        campusFiltro={campus}
      />

      {vista === 'mensal' && (
        <div>
          <h2 className="agenda-mes">{MESES[month]} {year}</h2>
          <div className="cal-grid grade-calendario">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => <div key={d} className="cal-head cabecalho-datas">{d}</div>)}
            {monthMatrix(year, month).map((dia) => {
              const feriado = feriadoEm(dia, campusFiltro)
              const doDia = itensDoDia(dia)
              return (
                <div key={dia} className={`cal-cell ${dia.slice(5, 7) !== String(month + 1).padStart(2, '0') ? 'out' : ''} ${feriado ? 'holiday' : ''}`}>
                  <strong>{dia.slice(8)}</strong>
                  {feriado && <div className="muted" style={{ fontSize: 11 }}>{feriado.nome}{feriado.abrangencia !== 'todos' ? ` · ${feriado.abrangencia}` : ''}</div>}
                  {doDia.slice(0, 3).map((e) => (
                    <button key={e.id} className={`event-chip ${e.nivelAtencao === 'alta' ? 'alta' : ''} ${e.status === 'aguardando_produtor' ? 'aguardando' : ''} ${destaqueStatus(e.status) ? 'status-alerta' : ''} ${e.status === 'cancelado' ? 'cancelado' : ''}`} type="button" data-testid={e.status === 'cancelado' ? 'evento-cancelado' : undefined} onClick={() => abrir(e)}>
                      <span className={e.status === 'cancelado' ? 'evento-cancelado-texto' : undefined}>{e.horaInicio} {e.nomeEvento}{e.ehFormatura ? ' · Formatura' : ''}{e.status === 'aguardando_produtor' ? ' · Aguardando Produtor(a)' : ''}</span>
                      {e.status === 'cancelado' ? <span className="badge red selo-cancelado">Cancelado</span> : destaqueStatus(e.status) ? ` · ${STATUS_LABEL[e.status]}` : ''}
                      {e.status !== 'cancelado' && alertasDoEvento(e, state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala, duplicidadesIgnoradas: state.duplicidadesIgnoradas }).length ? ' · alerta' : ''}
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {vista === 'semanal' && (
        <div className="week-grid grade-calendario agenda-semana">
          <div className="week-head cabecalho-datas">Local</div>
          {diasSemana.map((d) => <div key={d} className="week-head cabecalho-datas">{weekdayShort(d)} {d.slice(8)}</div>)}
          {[...new Set(diasSemana.flatMap((d) => itensDoDia(d).map((e) => e.localNome)))].map((local) => (
            <div key={local} style={{ display: 'contents' }}>
              <div className="week-name">{local}</div>
              {diasSemana.map((d) => {
                const items = itensDoDia(d).filter((e) => e.localNome === local)
                return (
                  <div key={d} className="week-cell">
                    {items.length ? items.map((e) => (
                      <button key={e.id} className={`event-chip ${e.status === 'aguardando_produtor' ? 'aguardando' : ''} ${destaqueStatus(e.status) ? 'status-alerta' : ''} ${e.status === 'cancelado' ? 'cancelado' : ''}`} type="button" data-testid={e.status === 'cancelado' ? 'evento-cancelado' : undefined} onClick={() => abrir(e)}>
                        <span className={e.status === 'cancelado' ? 'evento-cancelado-texto' : undefined}>{e.horaInicio} {e.nomeEvento}{e.status === 'aguardando_produtor' ? ' · Aguardando Produtor(a)' : ''}</span>
                        {e.status === 'cancelado' ? <span className="badge red selo-cancelado">Cancelado</span> : destaqueStatus(e.status) ? ` · ${STATUS_LABEL[e.status]}` : ''}
                      </button>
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
            <thead><tr><th>Horário</th><th>Evento</th><th>Campus</th><th>Local</th><th>Etapa</th><th>Produtor</th><th>Operação</th></tr></thead>
            <tbody>
              {itensDoDia(cursor).map((e) => {
                const pai = state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e
                return (
                <tr key={e.id} className={`clickable ${destaqueStatus(pai.status) ? 'status-alerta' : ''} ${pai.status === 'cancelado' ? 'evento-cancelado-linha' : ''}`} data-testid={pai.status === 'cancelado' ? 'evento-cancelado' : undefined} onClick={() => abrir(e)}>
                  <td className={pai.status === 'cancelado' ? 'evento-cancelado-texto' : undefined}>{pai.aberturaPortas ? `portas ${pai.aberturaPortas} · ` : ''}{e.montagemInicio || e.horaInicio}–{e.desmontagem || e.horaFim}</td>
                  <td className={pai.status === 'cancelado' ? 'evento-cancelado-texto' : undefined}>{e.nomeEvento}{pai.ehFormatura ? ' · Formatura' : ''}{pai.controleNumero ? ` · Controle ${pai.controleNumero}` : ''}{pai.reservaId ? ` | ID ${pai.reservaId}` : ''}{feriadoEm(e.data, pai.campus) ? ' · feriado' : ''}</td>
                  <td>{pai.campus}</td>
                  <td>{e.localNome}</td>
                  <td><span className={`badge ${pai.status === 'aguardando_produtor' ? 'orange' : ''} ${pai.status === 'cancelado' ? 'red selo-cancelado' : destaqueStatus(pai.status) ? 'amarelo' : ''}`}>{STATUS_LABEL[pai.status]}</span></td>
                  <td>{state.pessoas.find((p) => p.id === pai.produtorResponsavelId)?.apelido ?? '—'}</td>
                  <td>{pai.equipeExecucaoIds.map((id) => state.pessoas.find((p) => p.id === id)?.apelido).filter(Boolean).join(', ') || '—'}</td>
                </tr>
                )
              })}
            </tbody>
          </table>
          <p className="muted" style={{ padding: 12 }}>{formatDateBR(cursor)} {feriadoEm(cursor, campusFiltro) ? `· ${feriadoEm(cursor, campusFiltro)?.nome}` : ''}</p>
        </div>
      )}
      {aberto && <DetailDrawer item={aberto} onClose={() => setAberto(null)} />}
    </div>
  )
}
