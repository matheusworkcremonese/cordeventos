import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AgendaPage } from './pages/AgendaPage'
import { CadastrosPage } from './pages/CadastrosPage'
import { EscalaPage } from './pages/EscalaPage'
import { FilaPage } from './pages/FilaPage'
import { MeusPedidosPage } from './pages/MeusPedidosPage'
import { RelatoriosPage } from './pages/RelatoriosPage'
import { SolicitarPage } from './pages/SolicitarPage'
import { guiasDaPessoa } from './lib/acesso'
import { useSessao } from './hooks/useStore'

function HomeRedirect() {
  const sessao = useSessao()
  const guias = guiasDaPessoa(sessao)
  if (guias.includes('fila')) return <Navigate to="/fila" replace />
  if (guias.includes('solicitar')) return <Navigate to="/solicitar" replace />
  if (guias.includes('agenda')) return <Navigate to="/agenda" replace />
  if (guias.includes('escala')) return <Navigate to="/escala" replace />
  return <Navigate to="/solicitar" replace />
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomeRedirect />} />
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
