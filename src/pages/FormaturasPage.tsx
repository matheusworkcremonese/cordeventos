import { useMemo, useState, type ReactNode } from 'react'
import { formatDateBR } from '../lib/dates'
import { podeVerFormatura } from '../lib/visibilidade'
import { atualizarFormatura } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { completarFormando, ordenarFormandos, ROTULO_ORDENACAO_FORMANDOS } from '../lib/formandos'
import { exportarFormandosPdf } from '../lib/formandosPdf'
import type { ControleFormatura, OrdenacaoFormandos, StatusFormando } from '../types'

const VAZIA = (solicitacaoId: string): ControleFormatura => ({
  solicitacaoId,
  musicas: { entrada: '', juramento: '', colacao: '', saida: '', responsavelEdicao: '' },
  cerimonial: { roteiro: '', mestreCerimonias: '', mesaAutoridades: '' },
  entrada: { ordemChamada: '', protocolo: '' },
  homenagem: { homenageados: '', placas: '', falas: '' },
  formandos: [],
})

export function FormaturasPage() {
  const state = useAppState()
  const sessao = useSessao()
  const lista = useMemo(() => state.solicitacoes.filter((s) => s.ehFormatura && s.status !== 'cancelado'), [state.solicitacoes])
  const [aberta, setAberta] = useState(lista[0]?.id ?? '')
  const evento = lista.find((s) => s.id === aberta) ?? lista[0]
  const controle = state.formaturas.find((f) => f.solicitacaoId === evento?.id) ?? (evento ? VAZIA(evento.id) : null)
  const [novo, setNovo] = useState('')
  const [novaTurma, setNovaTurma] = useState('')
  const [novaMusica, setNovaMusica] = useState('')
  const [ordem, setOrdem] = useState<OrdenacaoFormandos>('nome')

  if (!podeVerFormatura(sessao)) return <p>A guia Formaturas é restrita aos produtores designados e à Coordenação/Gestão.</p>
  if (!evento || !controle) return <p>Nenhuma formatura na agenda.</p>

  const formandos = controle.formandos.map((item) => completarFormando(item))
  const formandosOrdenados = ordenarFormandos(formandos, ordem)
  const turmas = Array.from(new Set(formandos.map((f) => f.turma).filter(Boolean)))
  const contagem = {
    Presente: formandos.filter((f) => f.status === 'Presente').length,
    Cancelado: formandos.filter((f) => f.status === 'Cancelado').length,
    Pendente: formandos.filter((f) => f.status === 'Pendente').length,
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
        <p className="muted">Várias turmas podem colar juntas na mesma cerimônia. {turmas.length ? `Turmas: ${turmas.join(', ')}.` : ''}</p>
        <div className="row">
          <span className="badge green">Presente {contagem.Presente}</span>
          <span className="badge red">Cancelado {contagem.Cancelado}</span>
          <span className="badge">Pendente {contagem.Pendente}</span>
          <label className="muted" htmlFor="ordenar-formandos">Ordenar</label>
          <select id="ordenar-formandos" data-testid="ordenar-formandos" value={ordem} onChange={(e) => setOrdem(e.target.value as OrdenacaoFormandos)}>
            {(Object.keys(ROTULO_ORDENACAO_FORMANDOS) as OrdenacaoFormandos[]).map((modo) => (
              <option key={modo} value={modo}>{ROTULO_ORDENACAO_FORMANDOS[modo]}</option>
            ))}
          </select>
          <button className="btn" type="button" data-testid="exportar-formandos-pdf" onClick={() => exportarFormandosPdf(evento, formandosOrdenados, ordem)}>Exportar PDF</button>
        </div>
        <div className="table-wrap">
          <table data-testid="tabela-formandos">
            <thead><tr><th>Nome do formando</th><th>Turma</th><th>Música</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {formandosOrdenados.map((formando) => (
                <tr key={formando.id} data-testid={`formando-linha-${formando.id}`}>
                  <td><input data-testid={`formando-nome-${formando.id}`} value={formando.nome} onChange={(e) => gravar({ formandos: formandos.map((f) => f.id === formando.id ? { ...f, nome: e.target.value } : f) })} /></td>
                  <td><input data-testid={`formando-turma-${formando.id}`} value={formando.turma} onChange={(e) => gravar({ formandos: formandos.map((f) => f.id === formando.id ? { ...f, turma: e.target.value } : f) })} /></td>
                  <td><input data-testid={`formando-musica-${formando.id}`} value={formando.musica} onChange={(e) => gravar({ formandos: formandos.map((f) => f.id === formando.id ? { ...f, musica: e.target.value } : f) })} /></td>
                  <td>
                    <select data-testid={`formando-${formando.id}`} value={formando.status} onChange={(e) => gravar({ formandos: formandos.map((f) => f.id === formando.id ? { ...f, status: e.target.value as StatusFormando } : f) })}>
                      <option>Pendente</option>
                      <option>Presente</option>
                      <option>Cancelado</option>
                    </select>
                  </td>
                  <td><button className="btn secondary" type="button" data-testid={`remover-formando-${formando.id}`} onClick={() => gravar({ formandos: formandos.filter((f) => f.id !== formando.id) })}>Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid-3">
          <div className="field"><label>Nome do formando</label><input data-testid="novo-formando-nome" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Nome do formando" /></div>
          <div className="field"><label>Turma</label><input data-testid="novo-formando-turma" value={novaTurma} onChange={(e) => setNovaTurma(e.target.value)} placeholder="Turma" /></div>
          <div className="field"><label>Música</label><input data-testid="novo-formando-musica" value={novaMusica} onChange={(e) => setNovaMusica(e.target.value)} placeholder="Música" /></div>
        </div>
        <button className="btn" type="button" data-testid="adicionar-formando" onClick={() => {
          if (!novo.trim()) return
          gravar({ formandos: [...formandos, { id: crypto.randomUUID(), nome: novo.trim(), turma: novaTurma.trim(), musica: novaMusica.trim(), status: 'Pendente' }] })
          setNovo('')
          setNovaTurma('')
          setNovaMusica('')
        }}>Adicionar formando</button>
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
