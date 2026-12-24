import { useEffect, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { assetUrl } from '../lib/assets'
import { setSessao } from '../services/store'
import { useAppState } from '../hooks/useStore'
import { DemoPill } from './DemoPill'

export function PortaSolicitante({ children }: { children: ReactNode }) {
  const location = useLocation()
  const state = useAppState()
  const titulo = location.pathname.startsWith('/meus-pedidos') ? 'Meus pedidos' : 'Solicitar evento'

  useEffect(() => {
    if (state.sessaoId !== 'eq-sol') setSessao('eq-sol')
  }, [state.sessaoId])

  return (
    <div className="porta-publica" data-testid="porta-solicitante">
      <header className="porta-topo">
        <div className="porta-marca">
          <img src={assetUrl('brand/AssinaturaHorizontal-Branco.svg')} alt="Unisinos" />
          <div>
            <strong>{titulo}</strong>
            <div>CordEventos · Unisinos</div>
          </div>
        </div>
        <nav className="porta-nav">
          <NavLink to="/solicitar" className={({ isActive }) => (isActive ? 'on' : '')}>Solicitar</NavLink>
          <NavLink to="/meus-pedidos" className={({ isActive }) => (isActive ? 'on' : '')}>Meus pedidos</NavLink>
        </nav>
      </header>
      <main className="porta-conteudo">{children}</main>
      <DemoPill />
    </div>
  )
}
