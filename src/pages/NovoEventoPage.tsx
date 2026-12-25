import { useEffect, useState } from 'react'
import { limparRascunho, lerRascunho, salvarRascunho } from '../lib/intranetSession'
import { useNavigate } from 'react-router-dom'
import { catalogs, localPorId } from '../data/catalogs'
import { locaisParaEquipe } from '../data/locaisInfo'
import { PROMOCAO_DESCRITIVOS, PROMOCOES } from '../config/intakeSchema'
import { DiasEventoEditor, separarDias } from '../components/DiasEventoEditor'
import { AvisoAntecedencia } from '../components/AvisoAntecedencia'
import { PainelPublico } from '../components/PainelPublico'
import { PreviaLocal } from '../components/PreviaLocal'
import { capacidadeDoLocal, quantidadeOpcional, totalPrevistoParticipantes } from '../lib/publicoEvento'
import { proximoProtocolo, salvarSolicitacao } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { podeCriarEventoDireto } from '../lib/visibilidade'
import type { Campus, DiaEvento, Solicitacao } from '../types'

export function NovoEventoPage() {
  const state = useAppState()
  const sessao = useSessao()
  const navigate = useNavigate()
  const rascunhoNovo = lerRascunho('novo-evento')?.dados as {
    nome?: string
    dias?: DiaEvento[]
    campus?: Campus
    localId?: string
    tipo?: string
    produtorId?: string
    promocao?: string
    participantesInternos?: number | ''
    participantesExternos?: number | ''
  } | undefined
  const [nome, setNome] = useState(rascunhoNovo?.nome ?? '')
  const [dias, setDias] = useState<DiaEvento[]>(rascunhoNovo?.dias ?? [{ id: 'dia-principal', data: '2027-08-18', horaInicio: '09:00', horaFim: '11:00', observacao: '' }])
  const [campus, setCampus] = useState<Campus>(rascunhoNovo?.campus ?? 'SL')
  const [localId, setLocalId] = useState(rascunhoNovo?.localId ?? catalogs.locais.find((l) => l.nome === 'Sala CONSUN')?.id ?? catalogs.locais[0]?.id ?? '')
  const [tipo, setTipo] = useState(rascunhoNovo?.tipo ?? 'Institucional')
  const [produtorId, setProdutorId] = useState(rascunhoNovo?.produtorId ?? (sessao.papel === 'produtor' ? sessao.id : ''))
  const [promocao, setPromocao] = useState(rascunhoNovo?.promocao ?? '')
  const [participantesInternos, setParticipantesInternos] = useState<number | ''>(rascunhoNovo?.participantesInternos ?? '')
  const [participantesExternos, setParticipantesExternos] = useState<number | ''>(rascunhoNovo?.participantesExternos ?? '')
  const local = localPorId(localId)
  const capacidade = capacidadeDoLocal(local)
  const total = totalPrevistoParticipantes(participantesInternos, participantesExternos)

  useEffect(() => {
    salvarRascunho('novo-evento', '/novo-evento', {
      nome, dias, campus, localId, tipo, produtorId, promocao, participantesInternos, participantesExternos,
    })
  }, [nome, dias, campus, localId, tipo, produtorId, promocao, participantesInternos, participantesExternos])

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
      publicoEstimado: total,
      participantesInternos: quantidadeOpcional(participantesInternos),
      participantesExternos: quantidadeOpcional(participantesExternos),
      formato: 'Presencial',
      solicitanteId: sessao.id,
      solicitanteNome: sessao.nome,
      solicitanteEmail: sessao.email,
      unidade: 'Eventos',
      cursoArea: 'Equipe',
      promocao: promocao || undefined,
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
    limparRascunho('novo-evento')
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
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="novo-evento-promocao">Promoção</label>
            <select id="novo-evento-promocao" data-testid="novo-evento-promocao" value={promocao} onChange={(e) => setPromocao(e.target.value)}>
              <option value="">Selecione</option>
              {PROMOCOES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            {promocao && PROMOCAO_DESCRITIVOS[promocao] && (
              <div className="callout-promocao" data-testid="promocao-descritivo">{PROMOCAO_DESCRITIVOS[promocao]}</div>
            )}
          </div>
          <div className="field"><label>Produtor responsável</label>
            <select value={produtorId} onChange={(e) => setProdutorId(e.target.value)}>
              <option value="">Aguardando produtor</option>
              {state.pessoas.filter((p) => p.papel === 'produtor').map((p) => <option key={p.id} value={p.id}>{p.apelido}</option>)}
            </select>
          </div>
        </div>
        <DiasEventoEditor dias={dias} onChange={setDias} />
        <AvisoAntecedencia datas={dias.map((dia) => dia.data)} informativo />
        <div className="grid-2">
          <div className="field">
            <label htmlFor="novo-evento-internos">Participantes internos</label>
            <input id="novo-evento-internos" type="number" value={participantesInternos === '' ? '' : participantesInternos} onChange={(e) => setParticipantesInternos(e.target.value === '' ? '' : Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="novo-evento-externos">Participantes externos</label>
            <input id="novo-evento-externos" type="number" value={participantesExternos === '' ? '' : participantesExternos} onChange={(e) => setParticipantesExternos(e.target.value === '' ? '' : Number(e.target.value))} />
            <span className="help">Opcional. Se não houver público externo, deixe em branco (será considerado 0).</span>
          </div>
        </div>
        <PainelPublico total={total} capacidade={capacidade} />
        <div className="acoes-pagina">
          <button className="btn" type="button" data-testid="criar-evento" onClick={criar}>Criar evento</button>
        </div>
      </div>
    </div>
  )
}
