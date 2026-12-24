import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { catalogs, localPorId } from '../data/catalogs'
import { locaisParaEquipe } from '../data/locaisInfo'
import { DiasEventoEditor, separarDias } from '../components/DiasEventoEditor'
import { PreviaLocal } from '../components/PreviaLocal'
import { proximoProtocolo, salvarSolicitacao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { podeCriarEventoDireto } from '../lib/visibilidade'
import type { Campus, DiaEvento, Solicitacao } from '../types'

export function NovoEventoPage() {
  const state = useAppState()
  const sessao = useSessao()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [dias, setDias] = useState<DiaEvento[]>([{ id: 'dia-principal', data: '2027-08-18', horaInicio: '09:00', horaFim: '11:00', observacao: '' }])
  const [campus, setCampus] = useState<Campus>('SL')
  const [localId, setLocalId] = useState(catalogs.locais.find((l) => l.nome === 'Sala CONSUN')?.id ?? catalogs.locais[0]?.id ?? '')
  const [tipo, setTipo] = useState('Institucional')
  const [produtorId, setProdutorId] = useState(sessao.papel === 'produtor' ? sessao.id : '')
  const local = localPorId(localId)

  if (!podeCriarEventoDireto(sessao)) {
    return <p>Seu perfil não cria evento direto. A demanda entra pela triagem.</p>
  }

  function criar() {
    const { principal, extras } = separarDias(dias)
    if (!nome.trim() || !principal.data) return
    const evento: Solicitacao = {
      id: `sol-${crypto.randomUUID().slice(0, 8)}`,
      protocolo: proximoProtocolo(),
      status: produtorId ? 'produtor_definido' : 'aguardando_produtor',
      tipo,
      nomeEvento: nome.trim(),
      campus,
      data: principal.data,
      horaInicio: principal.horaInicio,
      horaFim: principal.horaFim,
      horarioObservacao: principal.observacao || undefined,
      diasExtras: extras,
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
    navigate(`/evento/${evento.id}`)
  }

  return (
    <div className="stack" data-testid="pagina-novo-evento">
      <div className="acoes-pagina">
        <button className="btn secondary" type="button" onClick={() => navigate(-1)}>Voltar</button>
      </div>
      <div className="card stack">
        <h2>Novo Evento</h2>
        <p className="muted">Para demandas que chegam por ramal, e-mail ou WhatsApp. O registro entra direto na Agenda e na Fila com origem Direto / Equipe.</p>
        <div className="grid-2">
          <div className="field"><label>Nome do evento</label><input data-testid="novo-evento-nome" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
          <div className="field"><label>Tipo</label>
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {catalogs.tipos.map((t) => <option key={t.id}>{t.nome}</option>)}
            </select>
          </div>
          <div className="field"><label>Campus</label>
            <select value={campus} onChange={(e) => setCampus(e.target.value as Campus)}>
              <option>SL</option><option>POA</option><option>Online</option>
            </select>
          </div>
          <div className="field"><label>Local</label>
            <select data-testid="novo-evento-local" value={localId} onChange={(e) => setLocalId(e.target.value)}>
              {locaisParaEquipe(catalogs.locais).map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            </select>
            {local && <PreviaLocal local={local} />}
          </div>
          <div className="field"><label>Produtor responsável</label>
            <select value={produtorId} onChange={(e) => setProdutorId(e.target.value)}>
              <option value="">Aguardando produtor</option>
              {state.pessoas.filter((p) => p.papel === 'produtor').map((p) => <option key={p.id} value={p.id}>{p.apelido}</option>)}
            </select>
          </div>
        </div>
        <DiasEventoEditor dias={dias} onChange={setDias} />
        <div className="acoes-pagina">
          <button className="btn" type="button" data-testid="criar-evento" onClick={criar}>Criar evento</button>
        </div>
      </div>
    </div>
  )
}
