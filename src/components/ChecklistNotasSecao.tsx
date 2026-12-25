import { useState } from 'react'
import {
  adicionarRegistroChecklist,
  alternarItemChecklist,
  removerRegistroChecklist,
  type TipoRegistroChecklist,
} from '../lib/checklistEvento'
import { notificarChecklist, useChecklist } from '../hooks/useChecklist'
import { useSessao } from '../hooks/useStore'
import { FolhaInferior } from './FolhaInferior'
import { ZonaPolegar } from './ZonaPolegar'

export function ChecklistNotasSecao({ eventoId, compacto = false }: { eventoId: string; compacto?: boolean }) {
  const sessao = useSessao()
  const lista = useChecklist().filter((item) => item.eventoId === eventoId)
  const [aberto, setAberto] = useState(false)
  const [tipo, setTipo] = useState<TipoRegistroChecklist>('item')
  const [texto, setTexto] = useState('')

  function salvar() {
    adicionarRegistroChecklist({ eventoId, colaboradorId: sessao.id, tipo, texto })
    notificarChecklist()
    setTexto('')
    setAberto(false)
  }

  return (
    <section className="card stack checklist-secao" data-testid="checklist-notas-evento">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>Checklist & Notas</h2>
        <button className="btn secondary checklist-add-desktop" type="button" data-testid="adicionar-checklist-evento" onClick={() => setAberto(true)}>
          + Adicionar item/nota
        </button>
      </div>
      {!lista.length && <p className="muted">Nenhum item ou nota neste evento.</p>}
      {lista.map((item) => (
        <div className="checklist-linha" key={item.id} data-testid={`checklist-linha-${item.id}`}>
          {item.tipo === 'item' ? (
            <button
              className={`checklist-check ${item.concluido ? 'on' : ''}`}
              type="button"
              data-testid={`marcar-${item.id}`}
              onClick={() => { alternarItemChecklist(item.id); notificarChecklist() }}
            >
              {item.concluido ? 'Concluído' : 'Pendente'}
            </button>
          ) : <span className="badge">Nota</span>}
          <span className={item.concluido ? 'evento-cancelado-texto' : undefined}>{item.texto}</span>
          <button className="btn ghost" type="button" onClick={() => { removerRegistroChecklist(item.id); notificarChecklist() }}>Remover</button>
        </div>
      ))}
      {!compacto && (
        <ZonaPolegar>
          <button className="btn" type="button" data-testid="adicionar-checklist-evento-mobile" onClick={() => setAberto(true)}>+ Adicionar item/nota</button>
        </ZonaPolegar>
      )}
      <FolhaInferior titulo="Novo item ou nota" aberto={aberto} onFechar={() => setAberto(false)} testId="folha-checklist-evento">
        <div className="row">
          <button className={`btn ${tipo === 'item' ? '' : 'secondary'}`} type="button" onClick={() => setTipo('item')}>Item</button>
          <button className={`btn ${tipo === 'nota' ? '' : 'secondary'}`} type="button" onClick={() => setTipo('nota')}>Nota</button>
        </div>
        <input data-testid="texto-checklist-evento" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: Levar cabo HDMI 15m" />
        <button className="btn" type="button" data-testid="salvar-checklist-evento" onClick={salvar}>Salvar</button>
      </FolhaInferior>
    </section>
  )
}
