import { useMemo, useState, type ReactNode } from 'react'
import { formatDateBR } from '../lib/dates'
import { podeVerFormatura } from '../lib/visibilidade'
import { atualizarFormatura } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import type { ControleFormatura, StatusFormando } from '../types'

const VAZIA = (solicitacaoId: string): ControleFormatura => ({
  solicitacaoId,
  musicas: { entrada: '', juramento: '', colacao: '', saida: '', responsavelEdicao: '' },
  cerimonial: { roteiro: '', mestreCerimonias: '', mesaAutoridades: '' },
  entrada: { ordemChamada: '', protocolo: '' },
  homenagem: { homenageados: '', placas: '', falas: '' },
  formandos: [],
})

const PROXIMO: Record<StatusFormando, StatusFormando> = {
  Pendente: 'Presente',
  Presente: 'Cancelado',
  Cancelado: 'Pendente',
}

export function FormaturasPage() {
  const state = useAppState()
  const sessao = useSessao()
  const lista = useMemo(() => state.solicitacoes.filter((s) => s.ehFormatura && s.status !== 'cancelado'), [state.solicitacoes])
  const [aberta, setAberta] = useState(lista[0]?.id ?? '')
  const evento = lista.find((s) => s.id === aberta) ?? lista[0]
  const controle = state.formaturas.find((f) => f.solicitacaoId === evento?.id) ?? (evento ? VAZIA(evento.id) : null)
  const [novo, setNovo] = useState('')

  if (!podeVerFormatura(sessao)) return <p>A guia Formaturas é restrita aos produtores designados e à Coordenação/Gestão.</p>
  if (!evento || !controle) return <p>Nenhuma formatura na agenda.</p>

  const contagem = {
    Presente: controle.formandos.filter((f) => f.status === 'Presente').length,
    Cancelado: controle.formandos.filter((f) => f.status === 'Cancelado').length,
    Pendente: controle.formandos.filter((f) => f.status === 'Pendente').length,
  }

  function gravar(patch: Partial<ControleFormatura>) {
    atualizarFormatura(evento.id, { ...controle, ...patch })
  }

  return (
    <div className="stack" data-testid="pagina-formaturas">
      <div className="row">
        {lista.map((item) => (
          <button key={item.id} className={`btn ${item.id === evento.id ? '' : 'secondary'}`} type="button" onClick={() => setAberta(item.id)}>
            {formatDateBR(item.data)} · {item.nomeEvento}
          </button>
        ))}
      </div>
      <div className="card stack">
        <h2>{evento.nomeEvento}</h2>
        <p className="muted">{formatDateBR(evento.data)} · {evento.localNome} · {evento.campus}</p>
      </div>
      <div className="grid-2">
        <Bloco titulo="Músicas">
          <Campo label="Entrada" value={controle.musicas.entrada} onChange={(v) => gravar({ musicas: { ...controle.musicas, entrada: v } })} />
          <Campo label="Juramento" value={controle.musicas.juramento} onChange={(v) => gravar({ musicas: { ...controle.musicas, juramento: v } })} />
          <Campo label="Colação" value={controle.musicas.colacao} onChange={(v) => gravar({ musicas: { ...controle.musicas, colacao: v } })} />
          <Campo label="Saída" value={controle.musicas.saida} onChange={(v) => gravar({ musicas: { ...controle.musicas, saida: v } })} />
          <Campo label="Responsável técnico de edição" value={controle.musicas.responsavelEdicao} onChange={(v) => gravar({ musicas: { ...controle.musicas, responsavelEdicao: v } })} />
        </Bloco>
        <Bloco titulo="Cerimonial">
          <Campo label="Roteiro" value={controle.cerimonial.roteiro} onChange={(v) => gravar({ cerimonial: { ...controle.cerimonial, roteiro: v } })} />
          <Campo label="Mestre de cerimônias" value={controle.cerimonial.mestreCerimonias} onChange={(v) => gravar({ cerimonial: { ...controle.cerimonial, mestreCerimonias: v } })} />
          <Campo label="Mesa de autoridades" value={controle.cerimonial.mesaAutoridades} onChange={(v) => gravar({ cerimonial: { ...controle.cerimonial, mesaAutoridades: v } })} />
        </Bloco>
        <Bloco titulo="Entrada">
          <Campo label="Ordem de chamada" value={controle.entrada.ordemChamada} onChange={(v) => gravar({ entrada: { ...controle.entrada, ordemChamada: v } })} />
          <Campo label="Protocolo de entrada" value={controle.entrada.protocolo} onChange={(v) => gravar({ entrada: { ...controle.entrada, protocolo: v } })} />
        </Bloco>
        <Bloco titulo="Homenagem">
          <Campo label="Homenageados" value={controle.homenagem.homenageados} onChange={(v) => gravar({ homenagem: { ...controle.homenagem, homenageados: v } })} />
          <Campo label="Placas" value={controle.homenagem.placas} onChange={(v) => gravar({ homenagem: { ...controle.homenagem, placas: v } })} />
          <Campo label="Falas" value={controle.homenagem.falas} onChange={(v) => gravar({ homenagem: { ...controle.homenagem, falas: v } })} />
        </Bloco>
      </div>
      <div className="card stack" data-testid="formandos-formatura">
        <h2>Confirmação de formandos</h2>
        <div className="row">
          <span className="badge green">Presente {contagem.Presente}</span>
          <span className="badge red">Cancelado {contagem.Cancelado}</span>
          <span className="badge">Pendente {contagem.Pendente}</span>
        </div>
        {controle.formandos.map((formando) => (
          <div key={formando.id} className="row" style={{ justifyContent: 'space-between' }}>
            <span>{formando.nome}</span>
            <button className="btn secondary" type="button" data-testid={`formando-${formando.id}`} onClick={() => gravar({
              formandos: controle.formandos.map((f) => f.id === formando.id ? { ...f, status: PROXIMO[f.status] } : f),
            })}>{formando.status}</button>
          </div>
        ))}
        <div className="row">
          <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Nome do formando" />
          <button className="btn" type="button" onClick={() => {
            if (!novo.trim()) return
            gravar({ formandos: [...controle.formandos, { id: crypto.randomUUID(), nome: novo.trim(), status: 'Pendente' }] })
            setNovo('')
          }}>Adicionar formando</button>
        </div>
      </div>
    </div>
  )
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="card stack"><h2>{titulo}</h2>{children}</section>
}

function Campo({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <div className="field"><label>{label}</label><input value={value} onChange={(e) => onChange(e.target.value)} /></div>
}
