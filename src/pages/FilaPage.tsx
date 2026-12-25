import { useMemo, useState } from 'react'
import { FILAS } from '../lib/workflow'
import { solicitacoesVisiveis } from '../lib/permissions'
import { STATUS_LABEL, type Solicitacao } from '../types'
import { formatDateBR } from '../lib/dates'
import { useAppState, useSessao } from '../hooks/useStore'
import { DetailDrawer } from '../components/DetailDrawer'
import { AlertasResumo } from '../components/AlertasResumo'
import { alertasDoEvento } from '../services/alerts'
import { podeCriarEventoDireto } from '../lib/visibilidade'
import { useNavigate } from 'react-router-dom'
import { eventoNoCampus } from '../lib/campusPreferencia'
import { SeletorCampus } from '../components/SeletorCampus'
import { useCampusPreferido } from '../hooks/useCampusPreferido'
import { FiltrosRecolhiveis } from '../components/FiltrosRecolhiveis'

export function FilaPage() {
  const state = useAppState()
  const sessao = useSessao()
  const navigate = useNavigate()
  const [campus, setCampus] = useCampusPreferido()
  const visiveis = solicitacoesVisiveis(sessao, state.solicitacoes).filter((s) => eventoNoCampus(s, campus))
  const [fila, setFila] = useState(FILAS[0].status)
  const [aberto, setAberto] = useState<Solicitacao | null>(null)
  const lista = useMemo(() => visiveis.filter((s) => s.status === fila), [visiveis, fila])

  return (
    <div className="stack">
      <div className="acoes-pagina">
        {podeCriarEventoDireto(sessao) && <button className="btn" type="button" data-testid="novo-evento" onClick={() => navigate('/novo-evento')}>+ Novo Evento</button>}
      </div>
      <FiltrosRecolhiveis>
        <SeletorCampus valor={campus} onChange={setCampus} />
      </FiltrosRecolhiveis>
      <AlertasResumo
        eventos={visiveis}
        bufferMontagemMin={state.bufferMontagemMin}
        bufferDesmontagemMin={state.bufferDesmontagemMin}
        pessoas={state.pessoas}
        escala={state.escala}
        onAbrir={setAberto}
        campusFiltro={campus}
      />
      <div className="kpi-grid">
        {FILAS.map((f) => (
          <button key={f.status} className="kpi" type="button" onClick={() => setFila(f.status)} style={{ textAlign: 'left', cursor: 'pointer', borderColor: fila === f.status ? '#21409A' : undefined }}>
            <span className="muted">{f.titulo}</span>
            <strong>{visiveis.filter((s) => s.status === f.status).length}</strong>
          </button>
        ))}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Protocolo</th>
              <th>ID</th>
              <th>Evento</th>
              <th>Data</th>
              <th>Campus</th>
              <th>Etapa</th>
              <th>Produtor</th>
              <th>Alertas</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((s) => {
              const alertas = alertasDoEvento(s, state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala, duplicidadesIgnoradas: state.duplicidadesIgnoradas })
              const destaque = s.status === 'cancelado' || s.status === 'adiado' || s.status === 'transferido'
              return (
              <tr key={s.id} className={`clickable ${destaque ? 'status-alerta' : ''}`} onClick={() => setAberto(s)}>
                <td>{s.protocolo}</td>
                <td data-testid={`reserva-${s.id}`}>{s.reservaId ? `[${s.reservaId}]` : '—'}</td>
                <td>{s.nomeEvento}{s.ehFormatura ? ' · Formatura' : ''}{s.origem === 'externo' ? <> <span className="badge orange">Externo</span></> : null}{s.origem === 'direto' ? <> <span className="badge">Direto / Equipe</span></> : null}</td>
                <td>{formatDateBR(s.data)}</td>
                <td>{s.campus}</td>
                <td><span className={`badge ${s.status === 'aguardando_produtor' ? 'orange' : ''} ${destaque ? 'amarelo' : ''}`}>{STATUS_LABEL[s.status]}</span></td>
                <td>{state.pessoas.find((p) => p.id === s.produtorResponsavelId)?.apelido ?? '—'}</td>
                <td>{alertas.length ? <span className="badge orange">{alertas.length}</span> : '—'}</td>
              </tr>
              )
            })}
            {!lista.length && (
              <tr><td colSpan={8} className="muted">Nenhum item nesta fila.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {aberto && <DetailDrawer item={aberto} onClose={() => setAberto(null)} />}
    </div>
  )
}
