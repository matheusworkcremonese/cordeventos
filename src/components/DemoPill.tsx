import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PORTA_EXTERNO, PORTA_SETOR } from '../lib/acessosEquipe'
import { isDemoMode, resetDemo, setPortaEntrada, setSessao } from '../services/store'
import { useAppState } from '../hooks/useStore'

const OPCOES = [
  { id: 'eq-adriano', label: 'Equipe (cadastrada)' },
  { id: 'eq-sol', label: 'Solicitante Interno (Intranet)' },
  { id: PORTA_EXTERNO, label: 'Solicitante Externo (Público)' },
  { id: PORTA_SETOR, label: 'Setor Parceiro (Somente Leitura)' },
  { id: 'eq-16', label: 'Técnico Matheus' },
  { id: 'eq-19', label: 'Produtor' },
]

export function DemoPill() {
  const state = useAppState()
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)
  if (!isDemoMode()) return null

  const valor = state.portaEntrada === 'externo'
    ? PORTA_EXTERNO
    : state.portaEntrada === 'setor'
      ? PORTA_SETOR
      : state.sessaoId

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
    navigate(id === 'eq-sol' ? '/solicitar' : '/inicio')
  }

  return (
    <div className="demo-pill" data-testid="demo-pill">
      {aberto && (
        <div className="demo-pill-menu">
          <label htmlFor="perfil-demo-pill">Ver como</label>
          <select id="perfil-demo-pill" value={valor} onChange={(e) => trocar(e.target.value)}>
            {OPCOES.map((opcao) => (
              <option key={opcao.id} value={opcao.id}>{opcao.label}</option>
            ))}
          </select>
          <button className="btn secondary" type="button" onClick={() => resetDemo()}>Reiniciar demo</button>
        </div>
      )}
      <button className="demo-pill-btn" type="button" onClick={() => setAberto((v) => !v)}>
        {aberto ? 'Fechar' : 'Demo'}
      </button>
    </div>
  )
}
