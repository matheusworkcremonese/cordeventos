import { useEffect, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PORTA_EXTERNO, PORTA_SETOR, portaDaRota } from '../lib/acessosEquipe'
import { assetUrl } from '../lib/assets'
import { isDemoMode, setPortaEntrada, setSessao } from '../services/store'
import { useAppState } from '../hooks/useStore'

export function PortaPublica({ titulo, children }: { titulo: string; children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const state = useAppState()
  const valor = state.portaEntrada === 'externo' ? PORTA_EXTERNO : state.portaEntrada === 'setor' ? PORTA_SETOR : state.sessaoId

  useEffect(() => {
    const porta = portaDaRota(location.pathname)
    if (porta) setPortaEntrada(porta)
  }, [location.pathname])

  function trocar(id: string) {
    if (id === PORTA_EXTERNO) {
      setPortaEntrada('externo')
      navigate('/externo')
      return
    }
    if (id === PORTA_SETOR) {
      setPortaEntrada('setor')
      navigate('/agenda-setores')
      return
    }
    setSessao(id)
    navigate(id === 'eq-sol' ? '/solicitar' : '/fila')
  }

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
        {isDemoMode() && (
          <div className="session-switch">
            <label className="muted" htmlFor="perfil-demo-porta">Ver como</label>
            <select id="perfil-demo-porta" value={valor} onChange={(e) => trocar(e.target.value)}>
              <option value="eq-adriano">Equipe (cadastrada)</option>
              <option value="eq-sol">Solicitante Interno (Intranet)</option>
              <option value={PORTA_EXTERNO}>Solicitante Externo (Público)</option>
              <option value={PORTA_SETOR}>Setor Parceiro (Somente Leitura)</option>
            </select>
          </div>
        )}
      </header>
      <main className="porta-conteudo">{children}</main>
    </div>
  )
}
