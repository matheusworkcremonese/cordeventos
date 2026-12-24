import { useMemo, useState } from 'react'
import { linhasExportacao, montarRelatorio } from '../lib/reports'
import { useAppState } from '../hooks/useStore'
import { MESES } from '../lib/dates'

export function RelatoriosPage() {
  const state = useAppState()
  const [ano, setAno] = useState(2027)
  const [mes, setMes] = useState<number | ''>('')
  const resumo = useMemo(() => montarRelatorio(state.solicitacoes, state.pessoas, ano, mes || undefined), [state, ano, mes])

  return (
    <div className="stack">
      <div className="row">
        <select value={ano} onChange={(e) => setAno(Number(e.target.value))}><option>2027</option><option>2026</option></select>
        <select value={mes} onChange={(e) => setMes(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Ano inteiro</option>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <button className="btn" type="button" onClick={() => { void import('../services/excelExport').then((m) => m.baixarRelatorio({ titulo: 'Relatório CordEventos', linhas: linhasExportacao(resumo), filename: `Relatorio_${ano}${mes ? `_${mes}` : ''}.xlsx`, formato: 'xlsx' })) }}>Exportar .xlsx</button>
        <button className="btn secondary" type="button" onClick={() => { void import('../services/excelExport').then((m) => m.baixarRelatorio({ titulo: 'Relatório CordEventos', linhas: linhasExportacao(resumo), filename: `Relatorio_${ano}${mes ? `_${mes}` : ''}.csv`, formato: 'csv' })) }}>Exportar .csv</button>
      </div>
      <div className="kpi-grid">
        <div className="kpi"><span className="muted">Eventos</span><strong>{resumo.total}</strong></div>
        <div className="kpi"><span className="muted">Campi</span><strong>{resumo.porCampus.length}</strong></div>
        <div className="kpi"><span className="muted">Tipos</span><strong>{resumo.porTipo.length}</strong></div>
        <div className="kpi"><span className="muted">Centros de custo</span><strong>{resumo.porCentroCusto.length}</strong></div>
      </div>
      <div className="grid-2">
        <Bloco titulo="Por mês" itens={resumo.porMes.map((m) => ({ chave: m.mes, quantidade: m.quantidade }))} />
        <Bloco titulo="Por campus" itens={resumo.porCampus} />
        <Bloco titulo="Por etapa" itens={resumo.porStatus} />
        <Bloco titulo="Por tipo" itens={resumo.porTipo} />
        <Bloco titulo="Uso de espaços" itens={resumo.porLocal} />
        <Bloco titulo="Centro de custo" itens={resumo.porCentroCusto} />
      </div>
      <div className="card">
        <h2>Carga da equipe</h2>
        <p className="muted">Inclui eventos de alta atenção, como formaturas, mesmo fora do dia da cerimônia.</p>
        <table>
          <thead><tr><th>Pessoa</th><th>Eventos</th><th>Alta atenção</th></tr></thead>
          <tbody>
            {resumo.cargaEquipe.map((c) => (
              <tr key={c.nome}><td>{c.nome}</td><td>{c.eventos}</td><td>{c.altaAtencao}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Bloco({ titulo, itens }: { titulo: string; itens: { chave: string; quantidade: number }[] }) {
  return (
    <div className="card">
      <h3>{titulo}</h3>
      {itens.map((i) => (
        <div key={i.chave} className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
          <span>{i.chave}</span><strong>{i.quantidade}</strong>
        </div>
      ))}
    </div>
  )
}
