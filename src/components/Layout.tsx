import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { PAPEL_LABEL } from '../types'
import { navDaPessoa, podeAcessarRota, rotuloDemo } from '../lib/acesso'
import { PORTA_EXTERNO, PORTA_SETOR } from '../lib/acessosEquipe'
import { resetDemo, setSessao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { isDemoMode } from '../services/store'
import { assetUrl } from '../lib/assets'
import { podeCriarEventoDireto } from '../lib/visibilidade'
import { NavegacaoInferior } from './NavegacaoInferior'
import { simularSessaoExpirada } from './SessaoIntranetOverlay'

const TITLES: Record<string, string> = {
  '/': 'Início',
  '/inicio': 'Início',
  '/minha-agenda': 'Minha Agenda',
  '/eventos': 'Eventos',
  '/checklist': 'Checklist',
  '/novo-evento': 'Novo Evento',
  '/equipe/solicitar': 'Solicitar',
  '/fila': 'Fila / Fluxo',
  '/agenda': 'Agenda',
  '/escala': 'Escala',
  '/locais': 'Locais / Técnica',
  '/formaturas': 'Formaturas',
  '/grandes-eventos': 'Grandes Eventos',
  '/relatorios': 'Relatórios',
  '/cadastros': 'Gestão / Acessos',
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
  const nav = navDaPessoa(sessao.papel === 'solicitante' ? state.pessoas.find((p) => p.id === 'eq-adriano') ?? sessao : sessao)
  const title = TITLES[location.pathname] ?? (location.pathname.startsWith('/locais/') ? 'Locais / Técnica' : location.pathname.startsWith('/evento/') ? 'Evento' : 'CordEventos')
  const pessoaTela = sessao.papel === 'solicitante' ? (state.pessoas.find((p) => p.id === 'eq-adriano') ?? sessao) : sessao
  const liberado = podeAcessarRota(pessoaTela, location.pathname)
  const podeNovoEvento = podeCriarEventoDireto(pessoaTela)

  useEffect(() => {
    if (sessao.papel === 'solicitante') setSessao('eq-adriano')
  }, [sessao.papel])

  function trocarPerfil(id: string) {
    if (id === PORTA_EXTERNO) {
      navigate('/externo')
      return
    }
    if (id === PORTA_SETOR) {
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

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <img className="brand-logo" src={assetUrl('brand/AssinaturaHorizontal-Branco.svg')} alt="Unisinos" />
          <p className="brand-sub">CordEventos · Gestão de Eventos</p>
        </div>
        <nav className="nav">
          {nav.map((item, indice) => (
            <span key={item.to} className="nav-bloco">
              <NavLink to={item.to} end={item.to === '/inicio'} className={({ isActive }) => (isActive ? 'active' : '')}>
                {item.label}
              </NavLink>
              {indice === 0 && podeNovoEvento && (
                <button className="nav-acao" type="button" data-testid="nav-novo-evento" onClick={() => navigate('/novo-evento')}>+ Novo Evento</button>
              )}
            </span>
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
          {nav.map((item, indice) => (
            <span key={item.to}>
              <NavLink to={item.to}>{item.label}</NavLink>
              {indice === 0 && podeNovoEvento && (
                <button className="nav-acao" type="button" onClick={() => navigate('/novo-evento')}>+ Novo Evento</button>
              )}
            </span>
          ))}
        </div>
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <div className="muted">{pessoaTela.apelido} · {PAPEL_LABEL[pessoaTela.papel]}</div>
          </div>
          <div className="session-switch">
            <label className="muted" htmlFor="perfil-demo">Ver como</label>
            <select
              id="perfil-demo"
              value={pessoaTela.id}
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
              <>
                <button className="btn secondary" type="button" data-testid="simular-sessao-expirada" onClick={() => simularSessaoExpirada(location.pathname)}>
                  Simular sessão expirada (Intranet + MFA)
                </button>
                <button className="btn secondary" type="button" onClick={() => resetDemo()}>Reiniciar demo</button>
              </>
            )}
          </div>
        </header>
        <div className="content">
          {liberado ? <Outlet /> : (
            <div className="card stack" data-testid="acesso-bloqueado">
              <h2>Acesso não liberado</h2>
              <p>Esta guia não está liberada para o seu e-mail institucional. Use a navegação disponível ou peça à Coordenação em Gestão / Acessos.</p>
              <button className="btn" type="button" onClick={() => navigate(nav[0]?.to ?? '/inicio')}>Voltar à área permitida</button>
            </div>
          )}
        </div>
      </div>
      <NavegacaoInferior />
    </div>
  )
}
