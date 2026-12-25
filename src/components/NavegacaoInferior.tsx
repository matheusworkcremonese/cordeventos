import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { navegacaoMobileEquipe } from '../lib/navegacaoMobile'
import { rotuloDemo } from '../lib/acesso'
import { resetDemo, setSessao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { simularSessaoExpirada } from './SessaoIntranetOverlay'

function rotuloBarra(label: string) {
  if (label === 'Locais / Técnica') return 'Locais'
  return label
}

export function NavegacaoInferior() {
  const sessao = useSessao()
  const state = useAppState()
  const navigate = useNavigate()
  const location = useLocation()
  const [mais, setMais] = useState(false)
  const { principais, mais: itensMais } = navegacaoMobileEquipe(sessao)

  return (
    <>
      <nav className="bottom-nav" data-testid="barra-inferior" aria-label="Navegação principal">
        {principais.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/inicio'} className={({ isActive }) => (isActive ? 'on' : '')}>
            {rotuloBarra(item.label)}
          </NavLink>
        ))}
        <button type="button" className={mais ? 'on' : ''} data-testid="abrir-mais" onClick={() => setMais(true)}>Mais</button>
      </nav>
      {mais && (
        <div className="mais-sheet-backdrop" onClick={() => setMais(false)}>
          <div className="mais-sheet" data-testid="menu-mais" onClick={(e) => e.stopPropagation()}>
            <strong>Mais</strong>
            {itensMais.map((item) => (
              <button key={item.to} type="button" className="mais-item" onClick={() => { setMais(false); navigate(item.to) }}>{item.label}</button>
            ))}
            <label htmlFor="perfil-mobile">Trocar colaborador</label>
            <select
              id="perfil-mobile"
              data-testid="perfil-mobile"
              value={sessao.id}
              onChange={(e) => {
                setSessao(e.target.value)
                setMais(false)
                navigate('/inicio')
              }}
            >
              {state.pessoas.filter((p) => p.papel !== 'solicitante').map((p) => (
                <option key={p.id} value={p.id}>{rotuloDemo(p)} — {p.apelido}</option>
              ))}
            </select>
            <button className="btn secondary" type="button" data-testid="simular-sessao-expirada-mobile" onClick={() => { setMais(false); simularSessaoExpirada(location.pathname) }}>
              Simular sessão expirada (Intranet + MFA)
            </button>
            <button className="btn secondary" type="button" onClick={() => { resetDemo(); setMais(false) }}>Reiniciar demo</button>
            <button className="btn ghost" type="button" onClick={() => setMais(false)}>Fechar</button>
          </div>
        </div>
      )}
    </>
  )
}
