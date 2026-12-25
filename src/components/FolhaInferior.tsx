import type { ReactNode } from 'react'

export function FolhaInferior({
  titulo, aberto, onFechar, children, testId,
}: {
  titulo: string
  aberto: boolean
  onFechar: () => void
  children: ReactNode
  testId?: string
}) {
  if (!aberto) return null
  return (
    <div className="folha-backdrop" onClick={onFechar}>
      <div className="folha-inferior" data-testid={testId} role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <strong>{titulo}</strong>
        {children}
        <button className="btn ghost" type="button" onClick={onFechar}>Fechar</button>
      </div>
    </div>
  )
}
