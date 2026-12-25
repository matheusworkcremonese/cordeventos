import type { ReactNode } from 'react'

export function ZonaPolegar({ children }: { children: ReactNode }) {
  return (
    <div className="zona-polegar" data-testid="zona-polegar">
      {children}
    </div>
  )
}
