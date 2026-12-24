import { infoDoLocal, localComFicha } from '../data/locaisInfo'
import { useAppState } from '../hooks/useStore'
import type { Local } from '../types'

export function LocalModal({ local, onClose }: { local: Local; onClose: () => void }) {
  const state = useAppState()
  const completo = localComFicha(local, state.fichasLocal)
  const info = infoDoLocal(completo)
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="modal stack" role="dialog" aria-label={`Local ${completo.nome}`} data-testid="modal-local">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>{completo.nome}</h2>
          <button className="btn ghost" type="button" onClick={onClose}>Fechar</button>
        </div>
        <img className="local-foto" src={info.fotoUrl} alt={`Foto de ${completo.nome}`} />
        <p>{info.descricao}</p>
        <p className="muted">{completo.campus} · {completo.capacidade || '—'} lugares · {info.recursos}</p>
      </div>
    </>
  )
}
