import { statusLimpezaLocal, TEXTO_LIMPEZA_NECESSARIA, TEXTO_LOCAL_LIMPO } from '../lib/limpezaLocal'
import { marcarLimpezaDoLocal } from '../services/store'
import { useAppState } from '../hooks/useStore'
import type { Solicitacao } from '../types'

export function IndicadorLimpezaLocal({
  localId,
  referencia,
}: {
  localId: string
  referencia?: Pick<Solicitacao, 'id' | 'data' | 'horaInicio'>
}) {
  const state = useAppState()
  if (!localId) return null
  const status = statusLimpezaLocal(localId, state.solicitacoes, referencia)
  if (!status.ultimoEvento || !status.indicador) return null

  if (status.limpo) {
    return (
      <div className="indicador-limpo" data-testid="indicador-limpeza-local">
        {TEXTO_LOCAL_LIMPO}
      </div>
    )
  }

  return (
    <div className="alerta-limpeza-local" data-testid="alerta-limpeza-local">
      <strong>{TEXTO_LIMPEZA_NECESSARIA}</strong>
      <p>Não há solicitação de limpeza após o último evento neste espaço ({status.ultimoEvento.protocolo} · {status.ultimoEvento.nomeEvento}).</p>
      <button
        className="btn"
        type="button"
        data-testid="registrar-limpeza-local"
        onClick={() => marcarLimpezaDoLocal(localId, referencia)}
      >
        Registrar solicitação de limpeza
      </button>
    </div>
  )
}
