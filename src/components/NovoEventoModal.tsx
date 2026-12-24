import { useState } from 'react'
import { catalogs } from '../data/catalogs'
import { locaisParaEquipe } from '../data/locaisInfo'
import { proximoProtocolo, salvarSolicitacao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import type { Campus, Solicitacao } from '../types'

export function NovoEventoModal({ onClose, onCriado }: { onClose: () => void; onCriado?: (evento: Solicitacao) => void }) {
  const state = useAppState()
  const sessao = useSessao()
  const [nome, setNome] = useState('')
  const [data, setData] = useState('2027-08-18')
  const [horaInicio, setHoraInicio] = useState('09:00')
  const [horaFim, setHoraFim] = useState('11:00')
  const [campus, setCampus] = useState<Campus>('SL')
  const [localId, setLocalId] = useState(catalogs.locais.find((l) => l.nome === 'Sala CONSUN')?.id ?? catalogs.locais[0]?.id ?? '')
  const [tipo, setTipo] = useState('Institucional')
  const [produtorId, setProdutorId] = useState(sessao.papel === 'produtor' ? sessao.id : '')

  function criar() {
    if (!nome.trim() || !data) return
    const local = catalogs.locais.find((l) => l.id === localId)
    const evento: Solicitacao = {
      id: `sol-${crypto.randomUUID().slice(0, 8)}`,
      protocolo: proximoProtocolo(),
      status: produtorId ? 'produtor_definido' : 'aguardando_produtor',
      tipo,
      nomeEvento: nome.trim(),
      campus,
      data,
      horaInicio,
      horaFim,
      localId: local?.id ?? 'loc-001',
      localNome: local?.nome ?? 'A definir',
      publicoEstimado: 0,
      formato: 'Presencial',
      solicitanteId: sessao.id,
      solicitanteNome: sessao.nome,
      solicitanteEmail: sessao.email,
      unidade: 'Eventos',
      cursoArea: 'Equipe',
      nivelAtencao: 'normal',
      janelaAntes: 1,
      janelaDepois: 0,
      produtorResponsavelId: produtorId || undefined,
      equipeExecucaoIds: [],
      respostas: {},
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      historico: [{
        id: crypto.randomUUID(),
        quando: new Date().toISOString(),
        quemId: sessao.id,
        quemNome: sessao.nome,
        acao: 'Criação direta',
        detalhe: 'Demanda recebida por ramal, e-mail ou WhatsApp',
      }],
      origem: 'direto',
    }
    salvarSolicitacao(evento)
    onCriado?.(evento)
    onClose()
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="modal stack" role="dialog" aria-label="Novo evento" data-testid="modal-novo-evento">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>Novo Evento</h2>
          <button className="btn ghost" type="button" onClick={onClose}>Fechar</button>
        </div>
        <p className="muted">Para demandas que chegam por ramal, e-mail ou WhatsApp. O registro entra direto na Agenda e na Fila com origem Direto / Equipe.</p>
        <div className="grid-2">
          <div className="field"><label>Nome do evento</label><input value={nome} onChange={(e) => setNome(e.target.value)} /></div>
          <div className="field"><label>Tipo</label>
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {catalogs.tipos.map((t) => <option key={t.id}>{t.nome}</option>)}
            </select>
          </div>
          <div className="field"><label>Data</label><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
          <div className="field"><label>Campus</label>
            <select value={campus} onChange={(e) => setCampus(e.target.value as Campus)}>
              <option>SL</option><option>POA</option><option>Online</option>
            </select>
          </div>
          <div className="field"><label>Início</label><input type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} /></div>
          <div className="field"><label>Término</label><input type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} /></div>
          <div className="field"><label>Local</label>
            <select value={localId} onChange={(e) => setLocalId(e.target.value)}>
              {locaisParaEquipe(catalogs.locais).map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </select>
          </div>
          <div className="field"><label>Produtor responsável</label>
            <select value={produtorId} onChange={(e) => setProdutorId(e.target.value)}>
              <option value="">Aguardando produtor</option>
              {state.pessoas.filter((p) => p.papel === 'produtor').map((p) => <option key={p.id} value={p.id}>{p.apelido}</option>)}
            </select>
          </div>
        </div>
        <button className="btn" type="button" onClick={criar}>Criar evento</button>
      </div>
    </>
  )
}
