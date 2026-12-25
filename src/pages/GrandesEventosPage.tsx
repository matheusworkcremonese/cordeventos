import { useMemo, useState } from 'react'
import { formatDateBR } from '../lib/dates'
import { ehGrandeEvento, podeVerGrandesEventos } from '../lib/visibilidade'
import { atualizarGrandeEvento } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { exportarGrandeEventoPdf } from '../lib/grandeEventoPdf'
import type { ControleGrandeEvento } from '../types'

const VAZIO = (solicitacaoId: string): ControleGrandeEvento => ({ solicitacaoId, orcamentos: [], rms: [], emails: [] })

export function GrandesEventosPage() {
  const state = useAppState()
  const sessao = useSessao()
  const lista = useMemo(() => state.solicitacoes.filter((s) => s.status !== 'cancelado' && ehGrandeEvento(s)), [state.solicitacoes])
  const [aberta, setAberta] = useState(lista[0]?.id ?? '')
  const evento = lista.find((s) => s.id === aberta) ?? lista[0]
  const controle = state.grandesEventos.find((g) => g.solicitacaoId === evento?.id) ?? (evento ? VAZIO(evento.id) : null)

  if (!podeVerGrandesEventos(sessao)) return <p>A guia Grandes Eventos é restrita aos produtores designados e à Coordenação/Gestão.</p>
  if (!evento || !controle) return <p>Nenhum grande evento na agenda.</p>

  const acimaMil = controle.orcamentos.some((o) => o.valor > 1000)
  const cotacoesOk = !acimaMil || controle.orcamentos.filter((o) => o.valor > 0).length >= 3

  function gravar(patch: Partial<ControleGrandeEvento>) {
    atualizarGrandeEvento(evento.id, { ...controle, ...patch })
  }

  return (
    <div className="stack" data-testid="pagina-grandes-eventos">
      <div className="row">
        {lista.map((item) => (
          <button key={item.id} className={`btn ${item.id === evento.id ? '' : 'secondary'}`} type="button" onClick={() => setAberta(item.id)}>
            {formatDateBR(item.data)} · {item.nomeEvento}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2>{evento.nomeEvento}</h2>
            <p className="muted">{formatDateBR(evento.data)} · {evento.localNome} · público {evento.publicoEstimado}</p>
          </div>
          <button className="btn" type="button" data-testid="exportar-grande-evento-pdf" onClick={() => exportarGrandeEventoPdf(evento, controle, state.pessoas)}>Exportar PDF</button>
        </div>
      </div>
      <section className="card stack" data-testid="bloco-orcamentos">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>Orçamentos</h2>
          <span className={`badge ${cotacoesOk ? 'green' : 'orange'}`}>{acimaMil ? (cotacoesOk ? '3 cotações ok' : 'Regra de 3 cotações acima de R$ 1.000') : 'Abaixo de R$ 1.000'}</span>
        </div>
        <table>
          <thead><tr><th>Item</th><th>Fornecedor</th><th>Valor</th><th>Status</th></tr></thead>
          <tbody>
            {controle.orcamentos.map((item) => (
              <tr key={item.id}><td>{item.item}</td><td>{item.fornecedor}</td><td>R$ {item.valor.toLocaleString('pt-BR')}</td><td>{item.status}</td></tr>
            ))}
          </tbody>
        </table>
        <button className="btn secondary" type="button" onClick={() => gravar({ orcamentos: [...controle.orcamentos, { id: crypto.randomUUID(), item: 'Novo item', fornecedor: '', valor: 0, status: 'Em cotação' }] })}>Adicionar orçamento</button>
      </section>
      <section className="card stack">
        <h2>Solicitações (RM / Suprimentos)</h2>
        <table>
          <thead><tr><th>RM</th><th>Fornecedor</th><th>Status</th></tr></thead>
          <tbody>
            {controle.rms.map((item) => <tr key={item.id}><td>{item.numeroRm}</td><td>{item.fornecedor}</td><td>{item.status}</td></tr>)}
          </tbody>
        </table>
        <button className="btn secondary" type="button" onClick={() => gravar({ rms: [...controle.rms, { id: crypto.randomUUID(), numeroRm: 'RM-nova', fornecedor: '', status: 'Aberta' }] })}>Adicionar RM</button>
      </section>
      <section className="card stack">
        <h2>Trocas de e-mail e aprovações</h2>
        {controle.emails.map((item) => (
          <div key={item.id} className="suggest">
            <strong>{item.quando} · {item.assunto}</strong>
            <div className="muted">{item.de} → {item.para} · {item.status} · aprovador {item.aprovador || '—'}</div>
          </div>
        ))}
        <button className="btn secondary" type="button" onClick={() => gravar({ emails: [...controle.emails, { id: crypto.randomUUID(), quando: '2027-08-18', de: sessao.apelido, para: '', assunto: 'Novo registro', status: 'Pendente', aprovador: '' }] })}>Registrar e-mail</button>
      </section>
    </div>
  )
}
