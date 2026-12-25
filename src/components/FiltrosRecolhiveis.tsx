import { useState, type ReactNode } from 'react'

export function FiltrosRecolhiveis({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="filtros-bloco">
      <button className="btn secondary filtros-toggle" type="button" data-testid="abrir-filtros" onClick={() => setAberto((v) => !v)}>
        {aberto ? 'Ocultar filtros' : 'Filtros'}
      </button>
      <div className={`filters ${aberto ? 'aberto' : ''}`}>{children}</div>
    </div>
  )
}
