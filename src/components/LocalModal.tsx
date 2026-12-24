import { infoDoLocal } from '../data/locaisInfo'
import type { Local } from '../types'

export function LocalModal({ local, onClose }: { local: Local; onClose: () => void }) {
  const info = infoDoLocal(local)
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="modal stack" role="dialog" aria-label={`Local ${local.nome}`} data-testid="modal-local">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>{local.nome}</h2>
          <button className="btn ghost" type="button" onClick={onClose}>Fechar</button>
        </div>
        <img className="local-foto" src={info.fotoUrl} alt={`Foto de ${local.nome}`} />
        <p>{info.descricao}</p>
        <p className="muted">{local.campus} · {local.capacidade || '—'} lugares · {info.recursos}</p>
      </div>
    </>
  )
}
