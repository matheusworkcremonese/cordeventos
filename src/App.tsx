import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { PortaPublica } from './components/PortaPublica'
import { PortaSolicitante } from './components/PortaSolicitante'
import { AgendaPage } from './pages/AgendaPage'
import { AgendaSetoresPage } from './pages/AgendaSetoresPage'
import { CadastrosPage } from './pages/CadastrosPage'
import { EscalaPage } from './pages/EscalaPage'
import { EventoPage } from './pages/EventoPage'
import { NovoEventoPage } from './pages/NovoEventoPage'
import { ExternoPage } from './pages/ExternoPage'
import { FilaPage } from './pages/FilaPage'
import { FormaturasPage } from './pages/FormaturasPage'
import { GrandesEventosPage } from './pages/GrandesEventosPage'
import { LocaisTecnicaPage } from './pages/LocaisTecnicaPage'
import { MeusPedidosPage } from './pages/MeusPedidosPage'
import { InicioPage } from './pages/InicioPage'
import { RelatoriosPage } from './pages/RelatoriosPage'
import { SolicitarPage } from './pages/SolicitarPage'
import { SessaoIntranetOverlay } from './components/SessaoIntranetOverlay'
import { MinhaAgendaPage } from './pages/MinhaAgendaPage'
import { EventosMobilePage } from './pages/EventosMobilePage'
import { ChecklistPage } from './pages/ChecklistPage'
import { destinoInicialEquipe } from './lib/navegacaoMobile'

function EntradaInicial() {
  const largura = typeof window !== 'undefined' ? window.innerWidth : 1280
  return <Navigate to={destinoInicialEquipe(largura)} replace />
}

export default function App() {
  return (
    <>
    <SessaoIntranetOverlay />
    <Routes>
      <Route path="/externo" element={<PortaPublica titulo="Solicitação externa"><ExternoPage /></PortaPublica>} />
      <Route path="/agenda-setores" element={<PortaPublica titulo="Agenda · outros setores"><AgendaSetoresPage /></PortaPublica>} />
      <Route path="/solicitar" element={<PortaSolicitante><SolicitarPage /></PortaSolicitante>} />
      <Route path="/meus-pedidos" element={<PortaSolicitante><MeusPedidosPage /></PortaSolicitante>} />
      <Route element={<Layout />}>
        <Route path="/" element={<EntradaInicial />} />
        <Route path="/inicio" element={<InicioPage />} />
        <Route path="/minha-agenda" element={<MinhaAgendaPage />} />
        <Route path="/eventos" element={<EventosMobilePage />} />
        <Route path="/checklist" element={<ChecklistPage />} />
        <Route path="/novo-evento" element={<NovoEventoPage />} />
        <Route path="/evento/:id" element={<EventoPage />} />
        <Route path="/equipe/solicitar" element={<SolicitarPage />} />
        <Route path="/fila" element={<FilaPage />} />
        <Route path="/agenda" element={<AgendaPage />} />
        <Route path="/escala" element={<EscalaPage />} />
        <Route path="/locais" element={<LocaisTecnicaPage />} />
        <Route path="/locais/:localId" element={<LocaisTecnicaPage />} />
        <Route path="/formaturas" element={<FormaturasPage />} />
        <Route path="/grandes-eventos" element={<GrandesEventosPage />} />
        <Route path="/relatorios" element={<RelatoriosPage />} />
        <Route path="/cadastros" element={<CadastrosPage />} />
        <Route path="*" element={<Navigate to="/inicio" replace />} />
      </Route>
    </Routes>
    </>
  )
}
