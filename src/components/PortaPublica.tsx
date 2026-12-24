import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { portaDaRota } from '../lib/acessosEquipe'
import { assetUrl } from '../lib/assets'
import { setPortaEntrada } from '../services/store'
import { DemoPill } from './DemoPill'

export function PortaPublica({ titulo, children }: { titulo: string; children: ReactNode }) {
  const location = useLocation()

  useEffect(() => {
    const porta = portaDaRota(location.pathname)
    if (porta) setPortaEntrada(porta)
  }, [location.pathname])

  return (
    <div className="porta-publica">
      <header className="porta-topo">
        <div className="porta-marca">
          <img src={assetUrl('brand/AssinaturaHorizontal-Branco.svg')} alt="Unisinos" />
          <div>
            <strong>{titulo}</strong>
            <div>CordEventos · Unisinos</div>
          </div>
        </div>
      </header>
      <main className="porta-conteudo">{children}</main>
      <DemoPill />
    </div>
  )
}
