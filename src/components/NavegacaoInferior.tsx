import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ATALHOS_MOBILE, navegacaoMobileEquipe } from '../lib/navegacaoMobile'
import { rotuloDemo } from '../lib/acesso'
import { resetDemo, setSessao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { simularSessaoExpirada } from './SessaoIntranetOverlay'
import { FolhaInferior } from './FolhaInferior'

export function NavegacaoInferior() {
  const sessao = useSessao()
  const state = useAppState()
  const navigate = useNavigate()
  const location = useLocation()
  const [mais, setMais] = useState(false)
  const { mais: itensMais } = navegacaoMobileEquipe(sessao)
  const maisAtivo = !ATALHOS_MOBILE.some((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`))

  return (
    <>
      <nav className="bottom-nav" data-testid="barra-inferior" aria-label="Navegação principal">
        {ATALHOS_MOBILE.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'on' : '')}>
            {item.label}
          </NavLink>
        ))}
        <button type="button" className={mais || maisAtivo ? 'on' : ''} data-testid="abrir-mais" onClick={() => setMais(true)}>Mais</button>
      </nav>
      <FolhaInferior titulo="Mais" aberto={mais} onFechar={() => setMais(false)} testId="menu-mais">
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
            navigate('/minha-agenda')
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
      </FolhaInferior>
    </>
  )
}
