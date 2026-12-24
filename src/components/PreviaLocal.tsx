import { useState } from 'react'
import { infoDoLocal, localComFicha } from '../data/locaisInfo'
import { useAppState } from '../hooks/useStore'
import type { Local } from '../types'
import { LocalModal } from './LocalModal'

export function PreviaLocal({ local }: { local: Local }) {
  const state = useAppState()
  const [aberto, setAberto] = useState(false)
  const completo = localComFicha(local, state.fichasLocal)
  const info = infoDoLocal(completo)
  return (
    <div className="previa-local" data-testid="previa-local">
      <img className="local-foto" data-testid="previa-local-foto" src={info.fotoUrl} alt={`Foto de ${completo.nome}`} />
      <button className="btn secondary" type="button" data-testid="ver-local" onClick={() => setAberto(true)}>Ver local</button>
      {aberto && <LocalModal local={completo} onClose={() => setAberto(false)} />}
    </div>
  )
}
