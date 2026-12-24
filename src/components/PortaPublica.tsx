import type { ReactNode } from 'react'
import { assetUrl } from '../lib/assets'
import { DemoPill } from './DemoPill'

export function PortaPublica({ titulo, children }: { titulo: string; children: ReactNode }) {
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
