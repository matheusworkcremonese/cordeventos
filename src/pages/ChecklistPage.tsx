import { useMemo, useState } from 'react'
import { FolhaInferior } from '../components/FolhaInferior'
import { ZonaPolegar } from '../components/ZonaPolegar'
import { notificarChecklist, useChecklist } from '../hooks/useChecklist'
import { useAppState, useSessao } from '../hooks/useStore'
import { dataReferenciaMobile } from '../lib/agendaPessoal'
import {
  adicionarRegistroChecklist,
  alternarItemChecklist,
  eventosDaSemana,
  filtrarChecklist,
  pessoaEscaladaNoEvento,
  removerRegistroChecklist,
  type FiltroChecklist,
  type TipoRegistroChecklist,
} from '../lib/checklistEvento'
import { formatDateBR } from '../lib/dates'
import { solicitacoesVisiveis } from '../lib/permissions'


export function ChecklistPage() {
  const state = useAppState()
  const sessao = useSessao()
  const lista = useChecklist()
  const referencia = dataReferenciaMobile(state.escala)
  const eventos = solicitacoesVisiveis(sessao, state.solicitacoes).filter((evento) => evento.status !== 'cancelado')
  const [filtro, setFiltro] = useState<FiltroChecklist>('semana')
  const eventosSemana = eventosDaSemana(eventos, referencia).sort((a, b) => `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`))
  const eventoPadrao = eventosSemana.find((evento) => pessoaEscaladaNoEvento(sessao, evento))?.id ?? eventosSemana[0]?.id ?? eventos[0]?.id ?? ''
  const [eventoId, setEventoId] = useState(eventoPadrao)
  const [folha, setFolha] = useState(false)
  const [tipo, setTipo] = useState<TipoRegistroChecklist>('item')
  const [texto, setTexto] = useState('')
  const [eventoNovo, setEventoNovo] = useState(eventoId)

  const visiveis = useMemo(
    () => filtrarChecklist(lista, { filtro, eventoId, referencia, pessoa: sessao, eventos }),
    [lista, filtro, eventoId, referencia, sessao, eventos],
  )

  const filtros = (
    <div className="abas-polegar" data-testid="filtros-checklist">
      <button className={`btn ${filtro === 'semana' ? '' : 'secondary'}`} type="button" data-testid="filtro-semana" onClick={() => setFiltro('semana')}>Todos da semana</button>
      <button className={`btn ${filtro === 'meus' ? '' : 'secondary'}`} type="button" data-testid="filtro-meus" onClick={() => setFiltro('meus')}>Meus eventos</button>
      <button className={`btn ${filtro === 'evento' ? '' : 'secondary'}`} type="button" data-testid="filtro-evento" onClick={() => setFiltro('evento')}>Por evento</button>
    </div>
  )

  function salvar() {
    adicionarRegistroChecklist({ eventoId: eventoNovo, colaboradorId: sessao.id, tipo, texto })
    notificarChecklist()
    setTexto('')
    setFolha(false)
  }

  return (
    <div className="stack tela-mobile-polegar" data-testid="pagina-checklist">
      <div className="controles-topo-desktop">
        {filtros}
        <button className="btn" type="button" onClick={() => setFolha(true)}>+ Adicionar item/nota</button>
      </div>
      {filtro === 'evento' && (
        <select data-testid="seletor-evento-checklist" value={eventoId} onChange={(e) => setEventoId(e.target.value)}>
          {eventos.map((evento) => <option key={evento.id} value={evento.id}>{formatDateBR(evento.data)} · {evento.nomeEvento}</option>)}
        </select>
      )}
      {!visiveis.length && <p className="muted">Nenhum item ou nota neste filtro.</p>}
      {visiveis.map((item) => {
        const evento = eventos.find((atual) => atual.id === item.eventoId)
        return (
          <div className="card checklist-linha" key={item.id} data-testid={`checklist-card-${item.id}`}>
            {item.tipo === 'item' ? (
              <button className={`checklist-check ${item.concluido ? 'on' : ''}`} type="button" onClick={() => { alternarItemChecklist(item.id); notificarChecklist() }}>
                {item.concluido ? 'Concluído' : 'Pendente'}
              </button>
            ) : <span className="badge">Nota</span>}
            <div>
              <strong>{item.texto}</strong>
              <div className="muted">{evento ? `${formatDateBR(evento.data)} · ${evento.nomeEvento}` : item.eventoId}</div>
            </div>
            <button className="btn ghost" type="button" onClick={() => { removerRegistroChecklist(item.id); notificarChecklist() }}>Remover</button>
          </div>
        )
      })}
      <ZonaPolegar>
        {filtros}
        <button className="btn" type="button" data-testid="adicionar-item-nota" onClick={() => { setEventoNovo(eventoId || eventos[0]?.id || ''); setFolha(true) }}>+ Adicionar item/nota</button>
      </ZonaPolegar>
      <FolhaInferior titulo="Adicionar item ou nota" aberto={folha} onFechar={() => setFolha(false)} testId="folha-novo-checklist">
        <label htmlFor="evento-novo-checklist">Evento</label>
        <select id="evento-novo-checklist" data-testid="evento-novo-checklist" value={eventoNovo} onChange={(e) => setEventoNovo(e.target.value)}>
          {eventos.map((evento) => <option key={evento.id} value={evento.id}>{formatDateBR(evento.data)} · {evento.nomeEvento}</option>)}
        </select>
        <div className="row">
          <button className={`btn ${tipo === 'item' ? '' : 'secondary'}`} type="button" onClick={() => setTipo('item')}>Item</button>
          <button className={`btn ${tipo === 'nota' ? '' : 'secondary'}`} type="button" onClick={() => setTipo('nota')}>Nota</button>
        </div>
        <input data-testid="texto-novo-checklist" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: Confirmar microfone sem fio com professor" />
        <button className="btn" type="button" data-testid="salvar-novo-checklist" onClick={salvar}>Salvar</button>
      </FolhaInferior>
    </div>
  )
}
