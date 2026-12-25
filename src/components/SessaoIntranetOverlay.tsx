import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  expirarSessaoIntranet,
  lerEstadoSessao,
  MFA_DEMO,
  reconectarIntranetMfa,
  registrarAtividade,
  sessaoExpirouPorInatividade,
} from '../lib/intranetSession'
import { assetUrl } from '../lib/assets'

export const EVENTO_EXPIRAR_SESSAO = 'cordeventos:expirar-sessao'

export function simularSessaoExpirada(rota: string) {
  expirarSessaoIntranet(rota)
  window.dispatchEvent(new Event(EVENTO_EXPIRAR_SESSAO))
}

export function SessaoIntranetOverlay() {
  const location = useLocation()
  const navigate = useNavigate()
  const rota = `${location.pathname}${location.search}`
  const [expirada, setExpirada] = useState(() => lerEstadoSessao().expirada)
  const [etapaMfa, setEtapaMfa] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    registrarAtividade(rota)
    const marcar = () => registrarAtividade(rota)
    const expirar = () => setExpirada(true)
    window.addEventListener('pointerdown', marcar)
    window.addEventListener('keydown', marcar)
    window.addEventListener(EVENTO_EXPIRAR_SESSAO, expirar)
    const timer = window.setInterval(() => {
      const estado = lerEstadoSessao()
      if (!estado.expirada && sessaoExpirouPorInatividade(estado)) {
        expirarSessaoIntranet(rota)
        setExpirada(true)
      }
    }, 30000)
    return () => {
      window.removeEventListener('pointerdown', marcar)
      window.removeEventListener('keydown', marcar)
      window.removeEventListener(EVENTO_EXPIRAR_SESSAO, expirar)
      window.clearInterval(timer)
    }
  }, [rota])

  if (!expirada) return null

  function reconectar() {
    const resultado = reconectarIntranetMfa(codigo)
    if (!resultado.ok) {
      setErro('Código MFA inválido. No modo demonstração use 123456.')
      return
    }
    setExpirada(false)
    setEtapaMfa(false)
    setCodigo('')
    setErro('')
    if (resultado.rota && resultado.rota !== rota) navigate(resultado.rota)
  }

  return (
    <div className="sessao-expirada" data-testid="sessao-expirada" role="dialog" aria-label="Sessão da Intranet expirada">
      <div className="sessao-expirada-card">
        <img src={assetUrl('brand/AssinaturaHorizontal-Branco.svg')} alt="Unisinos" />
        <h1>Sessão da Intranet expirada por inatividade</h1>
        <p>O rascunho em andamento foi salvo automaticamente neste aparelho. Ao reconectar, a mesma tela volta com os campos preenchidos.</p>
        {!etapaMfa ? (
          <button className="btn" type="button" data-testid="reconectar-intranet" onClick={() => setEtapaMfa(true)}>
            Reconectar via Intranet Unisinos (Microsoft Entra ID + MFA)
          </button>
        ) : (
          <div className="stack">
            <label htmlFor="codigo-mfa">Código MFA</label>
            <input id="codigo-mfa" data-testid="codigo-mfa" inputMode="numeric" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="123456" />
            <p className="muted">Demonstração: confirme o código {MFA_DEMO}.</p>
            {erro && <p className="badge red">{erro}</p>}
            <button className="btn" type="button" data-testid="confirmar-mfa" onClick={reconectar}>Confirmar MFA e restaurar</button>
          </div>
        )}
      </div>
    </div>
  )
}
