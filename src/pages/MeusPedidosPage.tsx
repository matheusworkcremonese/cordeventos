import { useState } from 'react'
import { solicitacoesVisiveis } from '../lib/permissions'
import { STATUS_LABEL, type Solicitacao } from '../types'
import { formatDateBR } from '../lib/dates'
import { useAppState, useSessao } from '../hooks/useStore'
import { DetailDrawer } from '../components/DetailDrawer'

export function MeusPedidosPage() {
  const state = useAppState()
  const sessao = useSessao()
  const lista = solicitacoesVisiveis(sessao, state.solicitacoes)
  const [aberto, setAberto] = useState<Solicitacao | null>(null)

  return (
    <div className="stack">
      <p className="muted">Acompanhe o protocolo e a etapa atual. Detalhes abrem ao lado, sem poluir a lista.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Protocolo</th><th>Evento</th><th>Data</th><th>Etapa</th></tr>
          </thead>
          <tbody>
            {lista.map((s) => (
              <tr key={s.id} className="clickable" onClick={() => setAberto(s)}>
                <td>{s.protocolo}</td>
                <td>{s.nomeEvento}</td>
                <td>{formatDateBR(s.data)}</td>
                <td><span className="badge">{STATUS_LABEL[s.status]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {aberto && sessao.papel === 'solicitante' && (
        <>
          <div className="drawer-backdrop" onClick={() => setAberto(null)} />
          <aside className="drawer stack" data-testid="pedido-solicitante">
            <h2>{aberto.nomeEvento}</h2>
            <div>Protocolo {aberto.protocolo}</div>
            <div>{formatDateBR(aberto.data)} · {aberto.horaInicio} às {aberto.horaFim}</div>
            <div>{aberto.campus} · {aberto.localNome}</div>
            <span className="badge">{STATUS_LABEL[aberto.status]}</span>
            <button className="btn secondary" type="button" onClick={() => setAberto(null)}>Fechar</button>
          </aside>
        </>
      )}
      {aberto && sessao.papel !== 'solicitante' && <DetailDrawer item={aberto} onClose={() => setAberto(null)} />}
    </div>
  )
}
