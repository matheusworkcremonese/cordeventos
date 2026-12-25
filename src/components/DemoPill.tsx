import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PORTA_EXTERNO, PORTA_SETOR } from '../lib/acessosEquipe'
import { telaDaRota } from '../lib/rotasPorta'
import { isDemoMode, resetDemo, setSessao } from '../services/store'
import { useAppState } from '../hooks/useStore'
import { simularSessaoExpirada } from './SessaoIntranetOverlay'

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
  const location = useLocation()
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)
  if (!isDemoMode()) return null

  const tela = telaDaRota(location.pathname)
  const valor = tela === 'externo'
    ? PORTA_EXTERNO
    : tela === 'agenda-setores'
      ? PORTA_SETOR
      : tela === 'solicitar' || tela === 'meus-pedidos'
        ? 'eq-sol'
        : state.sessaoId

  function trocar(id: string) {
    if (id === PORTA_EXTERNO) {
      navigate('/externo')
      return
    }
    if (id === PORTA_SETOR) {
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
          <button className="btn secondary" type="button" data-testid="simular-sessao-expirada" onClick={() => { setAberto(false); simularSessaoExpirada(location.pathname) }}>
            Simular sessão expirada (Intranet + MFA)
          </button>
          <button className="btn secondary" type="button" onClick={() => resetDemo()}>Reiniciar demo</button>
        </div>
      )}
      <button className="demo-pill-btn" type="button" onClick={() => setAberto((v) => !v)}>
        {aberto ? 'Fechar' : 'Demo'}
      </button>
    </div>
  )
}
