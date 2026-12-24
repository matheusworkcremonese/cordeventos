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
}: {
  eventos: Solicitacao[]
  bufferMontagemMin: number
  bufferDesmontagemMin: number
  pessoas?: Pessoa[]
  escala?: EscalaDia[]
  onAbrir: (evento: Solicitacao) => void
}) {
  const [filtro, setFiltro] = useState<TipoAlerta | ''>('')
  const alertas = useMemo(
    () => alertasDaLista(eventos, bufferMontagemMin, bufferDesmontagemMin, { pessoas, escala }),
    [eventos, bufferMontagemMin, bufferDesmontagemMin, pessoas, escala],
  )
  const ordem: Record<TipoAlerta, number> = { duplicidade: 0, limpeza: 1, mobiliario: 2, conflito: 3, aula: 4, operacao: 5, tecnico: 6, montagem: 7, relatorio: 8 }
  const visiveis = (filtro ? alertas.filter((a) => a.tipo === filtro) : alertas)
    .slice()
    .sort((a, b) => ordem[a.tipo] - ordem[b.tipo])
  if (!alertas.length) return null

  return (
    <div className="card stack" data-testid="alertas-resumo">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong>Alertas · {alertas.length}</strong>
        <div className="row">
          {TIPOS.map((t) => (
            <button
              key={t.id || 'todos'}
              className={`btn ${filtro === t.id ? '' : 'secondary'}`}
              type="button"
              onClick={() => setFiltro(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="stack">
        {visiveis.slice(0, 8).map((a) => {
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
