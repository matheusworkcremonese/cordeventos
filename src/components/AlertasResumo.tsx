import { useMemo, useState } from 'react'
import { alertasDaLista, type TipoAlerta } from '../services/alerts'
import type { EscalaDia, Pessoa, Solicitacao } from '../types'

const TIPOS: { id: TipoAlerta | ''; label: string }[] = [
  { id: '', label: 'Todos' },
  { id: 'relatorio', label: 'Relatório' },
  { id: 'conflito', label: 'Conflito' },
  { id: 'duplicidade', label: 'Duplicidade' },
  { id: 'limpeza', label: 'Limpeza' },
  { id: 'mobiliario', label: 'Mobiliário' },
  { id: 'aula', label: 'Aula' },
  { id: 'operacao', label: 'Operação' },
  { id: 'tecnico', label: 'Técnico' },
  { id: 'montagem', label: 'Montagem' },
]

export function AlertasResumo({
  eventos,
  bufferMontagemMin,
  bufferDesmontagemMin,
  pessoas,
  escala,
  onAbrir,
  recolhidoPorPadrao = true,
}: {
  eventos: Solicitacao[]
  bufferMontagemMin: number
  bufferDesmontagemMin: number
  pessoas?: Pessoa[]
  escala?: EscalaDia[]
  onAbrir: (evento: Solicitacao) => void
  recolhidoPorPadrao?: boolean
}) {
  const [filtro, setFiltro] = useState<TipoAlerta | ''>('')
  const [expandido, setExpandido] = useState(!recolhidoPorPadrao)
  const alertas = useMemo(
    () => alertasDaLista(eventos, bufferMontagemMin, bufferDesmontagemMin, { pessoas, escala }),
    [eventos, bufferMontagemMin, bufferDesmontagemMin, pessoas, escala],
  )
  const ordem: Record<TipoAlerta, number> = { duplicidade: 0, limpeza: 1, mobiliario: 2, conflito: 3, aula: 4, operacao: 5, tecnico: 6, montagem: 7, relatorio: 8 }
  const visiveis = (filtro ? alertas.filter((a) => a.tipo === filtro) : alertas)
    .slice()
    .sort((a, b) => ordem[a.tipo] - ordem[b.tipo])
  if (!alertas.length) return null

  const limite = expandido ? Math.max(8, visiveis.length) : 3
  const ocultos = Math.max(0, visiveis.length - Math.min(limite, visiveis.length))
  return (
    <div className={`card stack alertas-resumo ${expandido ? '' : 'recolhido'}`} data-testid="alertas-resumo">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <strong>Alertas</strong>
          {alertas.length > 3 ? (
            <span className="badge alertas-qtd" data-testid="alertas-quantidade">
              {alertas.length} alertas{!expandido && ocultos > 0 ? ` · +${ocultos} ocultos` : ''}
            </span>
          ) : (
            <span className="muted">{alertas.length}</span>
          )}
        </div>
        <div className="row">
          {expandido && TIPOS.map((t) => (
            <button
              key={t.id || 'todos'}
              className={`btn ${filtro === t.id ? '' : 'secondary'}`}
              type="button"
              onClick={() => setFiltro(t.id)}
            >
              {t.label}
            </button>
          ))}
          <button className="btn secondary" type="button" data-testid="expandir-alertas" onClick={() => setExpandido((v) => !v)}>
            {expandido ? 'Minimizar' : 'Expandir / Minimizar'}
          </button>
        </div>
      </div>
      <div className="stack alertas-lista">
        {visiveis.slice(0, limite).map((a) => {
          const evento = eventos.find((e) => e.id === a.eventoId)
          return (
            <button key={a.id} className="suggest cell-btn" type="button" onClick={() => evento && onAbrir(evento)}>
              <strong>{a.titulo}</strong>
              <div className="motivo">{evento?.protocolo} · {evento?.nomeEvento} — {a.detalhe}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
