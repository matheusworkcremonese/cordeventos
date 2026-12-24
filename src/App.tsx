import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { PortaPublica } from './components/PortaPublica'
import { AgendaPage } from './pages/AgendaPage'
import { AgendaSetoresPage } from './pages/AgendaSetoresPage'
import { CadastrosPage } from './pages/CadastrosPage'
import { EscalaPage } from './pages/EscalaPage'
import { ExternoPage } from './pages/ExternoPage'
import { FilaPage } from './pages/FilaPage'
import { MeusPedidosPage } from './pages/MeusPedidosPage'
import { InicioPage } from './pages/InicioPage'
import { RelatoriosPage } from './pages/RelatoriosPage'
import { SolicitarPage } from './pages/SolicitarPage'
import { useAppState, useSessao } from './hooks/useStore'

function HomeRedirect() {
  const sessao = useSessao()
  const state = useAppState()
  if (state.portaEntrada === 'externo') return <Navigate to="/externo" replace />
  if (state.portaEntrada === 'setor') return <Navigate to="/agenda-setores" replace />
  if (sessao.papel === 'solicitante') return <Navigate to="/solicitar" replace />
  return <Navigate to="/inicio" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/externo" element={<PortaPublica titulo="Solicitação externa"><ExternoPage /></PortaPublica>} />
      <Route path="/agenda-setores" element={<PortaPublica titulo="Agenda · outros setores"><AgendaSetoresPage /></PortaPublica>} />
      <Route element={<Layout />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/inicio" element={<InicioPage />} />
        <Route path="/solicitar" element={<SolicitarPage />} />
        <Route path="/meus-pedidos" element={<MeusPedidosPage />} />
        <Route path="/fila" element={<FilaPage />} />
        <Route path="/agenda" element={<AgendaPage />} />
        <Route path="/escala" element={<EscalaPage />} />
        <Route path="/relatorios" element={<RelatoriosPage />} />
        <Route path="/cadastros" element={<CadastrosPage />} />
      </Route>
    </Routes>
  )
}
