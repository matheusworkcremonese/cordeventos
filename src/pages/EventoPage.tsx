import { useNavigate, useParams } from 'react-router-dom'
import { DetailDrawer } from '../components/DetailDrawer'
import { useAppState } from '../hooks/useStore'
import { idEventoPai } from '../lib/jornada'

export function EventoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const evento = state.solicitacoes.find((item) => item.id === (id ? idEventoPai(id) : ''))
  if (!evento) {
    return (
      <div className="stack" data-testid="pagina-evento">
        <p>Evento não encontrado.</p>
        <button className="btn secondary" type="button" onClick={() => navigate('/agenda')}>Voltar</button>
      </div>
    )
  }
  return (
    <div data-testid="pagina-evento">
      <DetailDrawer item={evento} pagina onClose={() => navigate(-1)} />
    </div>
  )
}
