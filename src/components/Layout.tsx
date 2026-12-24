import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { PAPEL_LABEL } from '../types'
import { navDaPessoa, podeAcessarRota, rotuloDemo } from '../lib/acesso'
import { PORTA_EXTERNO, PORTA_SETOR } from '../lib/acessosEquipe'
import { resetDemo, setPortaEntrada, setSessao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { isDemoMode } from '../services/store'
import { assetUrl } from '../lib/assets'
import { PortaSolicitante } from './PortaSolicitante'

const TITLES: Record<string, string> = {
  '/inicio': 'Início',
  '/solicitar': 'Solicitar',
  '/meus-pedidos': 'Meus pedidos',
  '/fila': 'Fila / Fluxo',
  '/agenda': 'Agenda',
  '/escala': 'Escala',
  '/relatorios': 'Relatórios',
  '/cadastros': 'Cadastros',
}

const PERFIS_DEMO = [
  { id: 'eq-adriano', label: 'Equipe (cadastrada)' },
  { id: 'eq-sol', label: 'Solicitante Interno (Intranet)' },
  { id: PORTA_EXTERNO, label: 'Solicitante Externo (Público)' },
  { id: PORTA_SETOR, label: 'Setor Parceiro (Somente Leitura)' },
  { id: 'eq-09', label: 'Triagem' },
  { id: 'eq-19', label: 'Produtor' },
  { id: 'eq-16', label: 'Técnico' },
]

export function Layout() {
  const sessao = useSessao()
  const state = useAppState()
  const location = useLocation()
  const navigate = useNavigate()
  const nav = navDaPessoa(sessao)
  const title = TITLES[location.pathname] ?? 'CordEventos'
  const liberado = podeAcessarRota(sessao, location.pathname)

  if (state.portaEntrada === 'externo') return <Navigate to="/externo" replace />
  if (state.portaEntrada === 'setor') return <Navigate to="/agenda-setores" replace />

  function trocarPerfil(id: string) {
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
    const pessoa = state.pessoas.find((p) => p.id === id)
    if (pessoa?.papel === 'solicitante') {
      navigate('/solicitar')
      return
    }
    if (pessoa && !podeAcessarRota(pessoa, location.pathname)) {
      const destino = navDaPessoa(pessoa)[0]?.to ?? '/inicio'
      navigate(destino)
    }
  }

  if (sessao.papel === 'solicitante') {
    if (location.pathname === '/' || location.pathname === '/inicio') return <Navigate to="/solicitar" replace />
    return (
      <PortaSolicitante>
        {liberado ? <Outlet /> : (
          <div className="card stack" data-testid="acesso-bloqueado">
            <h2>Acesso não liberado</h2>
            <p>Esta área é da equipe de Eventos. Use Solicitar ou Meus pedidos.</p>
            <button className="btn" type="button" onClick={() => navigate('/solicitar')}>Voltar à solicitação</button>
          </div>
        )}
      </PortaSolicitante>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <img className="brand-logo" src={assetUrl('brand/AssinaturaHorizontal-Branco.svg')} alt="Unisinos" />
          <p className="brand-sub">CordEventos · Gestão de Eventos</p>
        </div>
        <nav className="nav">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          {isDemoMode() ? 'Modo demonstração' : 'Supabase conectado'}
          <br />
          2027 · uso interno
        </div>
      </aside>
      <div className="main">
        <div className="mobile-brand">
          <img src={assetUrl('brand/AssinaturaHorizontal-Branco.svg')} alt="Unisinos" />
          <span>CordEventos</span>
        </div>
        <div className="mobile-nav">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to}>{item.label}</NavLink>
          ))}
        </div>
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <div className="muted">{sessao.apelido} · {PAPEL_LABEL[sessao.papel]}</div>
          </div>
          <div className="session-switch">
            <label className="muted" htmlFor="perfil-demo">Ver como</label>
            <select
              id="perfil-demo"
              value={sessao.id}
              onChange={(e) => trocarPerfil(e.target.value)}
            >
              {isDemoMode() && (
                <optgroup label="Perfis de teste">
                  {PERFIS_DEMO.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Equipe">
                {state.pessoas.map((p) => (
                  <option key={p.id} value={p.id}>{rotuloDemo(p)} — {p.apelido}</option>
                ))}
              </optgroup>
            </select>
            {isDemoMode() && (
              <button className="btn secondary" type="button" onClick={() => resetDemo()}>Reiniciar demo</button>
            )}
          </div>
        </header>
        <div className="content">
          {liberado ? <Outlet /> : (
            <div className="card stack" data-testid="acesso-bloqueado">
              <h2>Acesso não liberado</h2>
              <p>Esta guia não está liberada para o seu e-mail institucional. Use a navegação disponível ou peça ao Coordenador/Gestor em Cadastros → Acessos da Equipe.</p>
              <button className="btn" type="button" onClick={() => navigate(nav[0]?.to ?? '/inicio')}>Voltar à área permitida</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
