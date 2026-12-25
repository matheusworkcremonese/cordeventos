import { useMemo, useState } from 'react'
import { eventoNoCampus, type FiltroCampus } from '../lib/campusPreferencia'
import { possiveisDuplicatas, alertasDaLista, type TipoAlerta } from '../services/alerts'
import { useAppState } from '../hooks/useStore'
import { DuplicidadeModal } from './DuplicidadeModal'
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

export function severidadeAlerta(tipo: TipoAlerta): 'alta' | 'media' | 'baixa' {
  if (tipo === 'conflito' || tipo === 'duplicidade' || tipo === 'tecnico') return 'alta'
  if (tipo === 'limpeza' || tipo === 'mobiliario' || tipo === 'operacao' || tipo === 'montagem') return 'media'
  return 'baixa'
}

const SEVERIDADE_LABEL = { alta: 'Alta', media: 'Média', baixa: 'Baixa' } as const

export function AlertasResumo({
  eventos,
  bufferMontagemMin,
  bufferDesmontagemMin,
  pessoas,
  escala,
  onAbrir,
  recolhidoPorPadrao = true,
  campusFiltro = '',
  mostrarVazio = false,
  embutido = false,
}: {
  eventos: Solicitacao[]
  bufferMontagemMin: number
  bufferDesmontagemMin: number
  pessoas?: Pessoa[]
  escala?: EscalaDia[]
  onAbrir: (evento: Solicitacao) => void
  recolhidoPorPadrao?: boolean
  campusFiltro?: FiltroCampus
  mostrarVazio?: boolean
  embutido?: boolean
}) {
  const state = useAppState()
  const [filtro, setFiltro] = useState<TipoAlerta | ''>('')
  const [expandido, setExpandido] = useState(!recolhidoPorPadrao)
  const [duplicidade, setDuplicidade] = useState<{ evento: Solicitacao; outro: Solicitacao } | null>(null)
  const eventosCampus = useMemo(
    () => eventos.filter((evento) => eventoNoCampus(evento, campusFiltro)),
    [eventos, campusFiltro],
  )
  const alertas = useMemo(
    () => alertasDaLista(eventosCampus, bufferMontagemMin, bufferDesmontagemMin, { pessoas, escala, duplicidadesIgnoradas: state.duplicidadesIgnoradas }),
    [eventosCampus, bufferMontagemMin, bufferDesmontagemMin, pessoas, escala, state.duplicidadesIgnoradas],
  )
  const ordem: Record<TipoAlerta, number> = { duplicidade: 0, limpeza: 1, mobiliario: 2, conflito: 3, aula: 4, operacao: 5, tecnico: 6, montagem: 7, relatorio: 8 }
  const visiveis = (filtro ? alertas.filter((a) => a.tipo === filtro) : alertas)
    .slice()
    .sort((a, b) => ordem[a.tipo] - ordem[b.tipo])
  const mostrarCampus = !campusFiltro
  if (!alertas.length) {
    return (
      <>
        {mostrarVazio ? <p className="muted" data-testid="alertas-resumo">Nenhum alerta ativo.</p> : null}
        {duplicidade && (
          <DuplicidadeModal evento={duplicidade.evento} outro={duplicidade.outro} onClose={() => setDuplicidade(null)} />
        )}
      </>
    )
  }

  const limite = expandido ? Math.max(8, visiveis.length) : 3
  const ocultos = Math.max(0, visiveis.length - Math.min(limite, visiveis.length))
  return (
    <div className={`${embutido ? '' : 'card '}stack alertas-resumo ${expandido ? '' : 'recolhido'}`} data-testid="alertas-resumo" data-campus={campusFiltro || 'Todos'}>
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
          const evento = eventosCampus.find((e) => e.id === a.eventoId)
          const severidade = severidadeAlerta(a.tipo)
          return (
            <button key={a.id} className={`suggest cell-btn alerta-item ${severidade}`} type="button" data-testid={a.tipo === 'duplicidade' ? 'alerta-duplicidade' : 'alerta-item'} onClick={() => {
              if (!evento) return
              if (a.tipo === 'duplicidade') {
                const outro = possiveisDuplicatas(evento, state.solicitacoes, state.duplicidadesIgnoradas)[0]
                if (outro) {
                  setDuplicidade({ evento, outro })
                  return
                }
              }
              onAbrir(evento)
            }}>
              <div className="row alerta-meta">
                <span className={`badge alerta-severidade ${severidade}`}>{SEVERIDADE_LABEL[severidade]}</span>
                {mostrarCampus && evento && <span className="badge" data-testid="alerta-campus">{evento.campus}</span>}
                <strong className="alerta-codigo">{evento?.protocolo}</strong>
              </div>
              <strong>{a.titulo}</strong>
              <div className="alerta-descricao">{evento?.nomeEvento} — {a.detalhe}</div>
            </button>
          )
        })}
      </div>
      {duplicidade && (
        <DuplicidadeModal evento={duplicidade.evento} outro={duplicidade.outro} onClose={() => setDuplicidade(null)} />
      )}
    </div>
  )
}
