import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { catalogs, localPorId } from '../data/catalogs'
import { fichaLocalPadrao, infoDoLocal, locaisParaEquipe } from '../data/locaisInfo'
import { exportarRiderPdf } from '../lib/riderPdf'
import { podeEditarAbaLocal, podeVerLocaisTecnica } from '../lib/visibilidade'
import { atualizarFichaLocal, removerLocal } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { SeletorCampus } from '../components/SeletorCampus'
import { IndicadorLimpezaLocal } from '../components/IndicadorLimpezaLocal'
import { useCampusPreferido } from '../hooks/useCampusPreferido'
import { FiltrosRecolhiveis } from '../components/FiltrosRecolhiveis'
import { normalizarItemRider } from '../lib/riderVoltagem'
import { CATEGORIAS_RIDER, VOLTAGENS_RIDER, type AbaLocalTecnica, type CategoriaRider, type FichaLocal, type ItemRiderLocal, type VoltagemRider } from '../types'

const ABAS: { id: AbaLocalTecnica; label: string }[] = [
  { id: 'rider', label: 'Rider' },
  { id: 'estoque', label: 'Estoque / Materiais' },
  { id: 'manutencao', label: 'Manutenção' },
  { id: 'mobiliario', label: 'Mobiliário' },
  { id: 'relatorios', label: 'Relatórios' },
]

export function LocaisTecnicaPage() {
  const { localId } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const sessao = useSessao()
  const [busca, setBusca] = useState('')
  const [campus, setCampus] = useCampusPreferido()
  const removidos = state.locaisRemovidos ?? []
  const locais = useMemo(() => locaisParaEquipe(catalogs.locais)
    .filter((l) => l.capacidade >= 30)
    .filter((l) => !removidos.includes(l.id))
    .filter((l) => !campus || l.campus === campus || l.campus === 'Ambos')
    .filter((l) => !busca || l.nome.toLowerCase().includes(busca.toLowerCase())), [busca, campus, removidos])

  if (!podeVerLocaisTecnica(sessao)) return <p>Acesso restrito à equipe técnica, produção e coordenação.</p>

  if (localId) {
    const local = localPorId(localId) ?? catalogs.locais.find((l) => l.id === localId)
    if (!local || (state.locaisRemovidos ?? []).includes(local.id)) return <p>Local não encontrado.</p>
    return <FichaLocalView localId={local.id} onVoltar={() => navigate('/locais')} />
  }

  return (
    <div className="stack" data-testid="locais-tecnica">
      <FiltrosRecolhiveis>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar local" />
        <SeletorCampus valor={campus} onChange={setCampus} />
      </FiltrosRecolhiveis>
      <div className="locais-grid">
        {locais.map((local) => {
          const ficha = state.fichasLocal.find((f) => f.localId === local.id)
          const info = infoDoLocal({ ...local, fotoUrl: ficha?.fotoUrl || local.fotoUrl, descricao: ficha?.descricao || local.descricao })
          return (
            <button key={local.id} className="card local-card" type="button" onClick={() => navigate(`/locais/${local.id}`)}>
              <img src={info.fotoUrl} alt="" />
              <strong>{local.nome}</strong>
              <span className="muted">{local.campus === 'Ambos' ? 'SL/POA' : local.campus} · {local.capacidade} lugares</span>
              <span>{info.descricao}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function FichaLocalView({ localId, onVoltar }: { localId: string; onVoltar: () => void }) {
  const state = useAppState()
  const sessao = useSessao()
  const local = localPorId(localId)!
  const ficha = state.fichasLocal.find((f) => f.localId === localId) ?? fichaLocalPadrao(local)
  const [aba, setAba] = useState<AbaLocalTecnica>('rider')
  const info = infoDoLocal({ ...local, fotoUrl: ficha.fotoUrl, descricao: ficha.descricao })
  const podeEditar = podeEditarAbaLocal(sessao, aba)
  const podeFoto = sessao.papel === 'tecnico' || sessao.papel === 'coordenador' || sessao.papel === 'responsavel_escala'
  const [editandoFicha, setEditandoFicha] = useState(false)
  const [fotoUrl, setFotoUrl] = useState(ficha.fotoUrl ?? '')
  const [descricao, setDescricao] = useState(ficha.descricao ?? info.descricao)
  const [salvo, setSalvo] = useState(false)
  const [riderSalvo, setRiderSalvo] = useState(false)
  const riderItens = (ficha.riderItens?.length ? ficha.riderItens : fichaLocalPadrao(local).riderItens ?? []).map((item) => normalizarItemRider(item))
  const [confirmarRemocao, setConfirmarRemocao] = useState(false)
  const podeRemover = sessao.papel === 'coordenador' || sessao.papel === 'tecnico' || sessao.papel === 'responsavel_escala'

  function gravar(patch: Partial<FichaLocal>) {
    atualizarFichaLocal(localId, { ...ficha, riderItens, ...patch })
  }

  function salvarFicha() {
    gravar({ fotoUrl: fotoUrl || undefined, descricao })
    setEditandoFicha(false)
    setSalvo(true)
    window.setTimeout(() => setSalvo(false), 2000)
  }

  function atualizarItem(id: string, patch: Partial<ItemRiderLocal>) {
    gravar({ riderItens: riderItens.map((item) => item.id === id ? { ...item, ...patch } : item) })
  }

  return (
    <div className="stack" data-testid="ficha-local">
      <div className="acoes-pagina">
        <button className="btn secondary" type="button" onClick={onVoltar}>Voltar aos locais</button>
        {podeRemover && (
          <button className="btn alert" type="button" data-testid="remover-espaco" onClick={() => setConfirmarRemocao(true)}>Remover espaço</button>
        )}
      </div>
      <IndicadorLimpezaLocal localId={localId} />
      {confirmarRemocao && (
        <>
          <div className="drawer-backdrop" onClick={() => setConfirmarRemocao(false)} />
          <div className="modal stack" data-testid="confirmar-remover-espaco">
            <h2>Remover espaço</h2>
            <p>Remover <strong>{local.nome}</strong> da lista de Locais / Técnica? Os eventos já registrados continuam no histórico.</p>
            <div className="row">
              <button className="btn alert" type="button" data-testid="confirmar-remover-espaco-btn" onClick={() => { removerLocal(localId); onVoltar() }}>Confirmar remoção</button>
              <button className="btn secondary" type="button" onClick={() => setConfirmarRemocao(false)}>Cancelar</button>
            </div>
          </div>
        </>
      )}
      <div className="local-hero">
        <img className="local-foto" src={info.fotoUrl} alt={`Foto de ${local.nome}`} />
        <div>
          <h2>{local.nome}</h2>
          <p className="muted">{local.campus} · {local.capacidade} lugares</p>
          <p data-testid="descricao-local">{info.descricao}</p>
          {podeFoto && !editandoFicha && (
            <div className="acoes-pagina">
              <button className="btn secondary" type="button" data-testid="editar-ficha-local" onClick={() => {
                setFotoUrl(ficha.fotoUrl ?? '')
                setDescricao(ficha.descricao ?? info.descricao)
                setEditandoFicha(true)
              }}>Editar</button>
              {salvo && <span className="badge green" data-testid="ficha-salva">Salvo</span>}
            </div>
          )}
          {podeFoto && editandoFicha && (
            <div className="grid-2" data-testid="editor-ficha-local">
              <div className="field"><label>URL da foto</label><input data-testid="url-foto-local" value={fotoUrl} onChange={(e) => setFotoUrl(e.target.value)} /></div>
              <div className="field"><label>Enviar foto</label><input data-testid="upload-foto-local" type="file" accept="image/*" onChange={(e) => {
                const arquivo = e.target.files?.[0]
                if (!arquivo) return
                const leitor = new FileReader()
                leitor.onload = () => setFotoUrl(String(leitor.result || ''))
                leitor.readAsDataURL(arquivo)
              }} /></div>
              <div className="field" style={{ gridColumn: '1 / -1' }}><label>Breve descrição</label><textarea data-testid="descricao-local-edit" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
              <div className="acoes-pagina">
                <button className="btn" type="button" data-testid="salvar-ficha-local" onClick={salvarFicha}>Salvar</button>
                <button className="btn secondary" type="button" onClick={() => setEditandoFicha(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="row">
        {ABAS.map((item) => (
          <button key={item.id} className={`btn ${aba === item.id ? '' : 'secondary'}`} type="button" onClick={() => setAba(item.id)}>{item.label}</button>
        ))}
      </div>
      {!podeEditar && <p className="muted" data-testid="local-somente-leitura">Somente leitura nesta aba. Produtores editam apenas Mobiliário.</p>}
      {aba === 'rider' && (
        <div className="card stack" data-testid="rider-estruturado">
          <div className="acoes-pagina">
            <button className="btn secondary" type="button" data-testid="exportar-rider-pdf" onClick={() => exportarRiderPdf(local, info.descricao, info.fotoUrl, riderItens)}>Exportar Rider em PDF</button>
            {podeEditar && (
              <>
                <button className="btn" type="button" data-testid="adicionar-item-rider" onClick={() => gravar({
                  riderItens: [...riderItens, {
                    id: crypto.randomUUID(),
                    categoria: CATEGORIAS_RIDER[0],
                    equipamento: 'Novo equipamento',
                    quantidade: 1,
                    especificacao: '',
                    observacao: '',
                    voltagem: 'N/A',
                  }],
                })}>Adicionar equipamento</button>
                <button className="btn secondary" type="button" data-testid="salvar-rider" onClick={() => {
                  gravar({ riderItens })
                  setRiderSalvo(true)
                  window.setTimeout(() => setRiderSalvo(false), 2000)
                }}>Salvar rider</button>
                {riderSalvo && <span className="badge green" data-testid="rider-salvo">Salvo</span>}
              </>
            )}
          </div>
          {CATEGORIAS_RIDER.map((categoria) => {
            const itens = riderItens.filter((item) => item.categoria === categoria)
            if (!itens.length && !podeEditar) return null
            return (
              <div key={categoria} className="stack">
                <h3>{categoria}</h3>
                <div className="table-wrap">
                <table className="rider-tabela">
                  <thead><tr><th>Categoria</th><th>Equipamento</th><th>Qtd</th><th>Voltagem</th><th>Especificação / Modelo</th><th>Observação</th>{podeEditar && <th></th>}</tr></thead>
                  <tbody>
                    {itens.map((item) => (
                      <tr key={item.id}>
                        <td>{podeEditar ? (
                          <select value={item.categoria} onChange={(e) => atualizarItem(item.id, { categoria: e.target.value as CategoriaRider })}>
                            {CATEGORIAS_RIDER.map((opcao) => <option key={opcao}>{opcao}</option>)}
                          </select>
                        ) : item.categoria}</td>
                        <td>{podeEditar ? <input value={item.equipamento} onChange={(e) => atualizarItem(item.id, { equipamento: e.target.value })} /> : item.equipamento}</td>
                        <td>{podeEditar ? <input type="number" value={item.quantidade} onChange={(e) => atualizarItem(item.id, { quantidade: Number(e.target.value) })} /> : item.quantidade}</td>
                        <td data-testid={`voltagem-${item.id}`}>{podeEditar ? (
                          <select value={item.voltagem ?? 'N/A'} onChange={(e) => atualizarItem(item.id, { voltagem: e.target.value as VoltagemRider })}>
                            {VOLTAGENS_RIDER.map((opcao) => <option key={opcao}>{opcao}</option>)}
                          </select>
                        ) : (item.voltagem ?? 'N/A')}</td>
                        <td>{podeEditar ? <input value={item.especificacao} onChange={(e) => atualizarItem(item.id, { especificacao: e.target.value })} /> : item.especificacao}</td>
                        <td>{podeEditar ? <input value={item.observacao} onChange={(e) => atualizarItem(item.id, { observacao: e.target.value })} /> : item.observacao}</td>
                        {podeEditar && <td><button className="btn secondary" type="button" onClick={() => gravar({ riderItens: riderItens.filter((atual) => atual.id !== item.id) })}>Remover</button></td>}
                      </tr>
                    ))}
                    {!itens.length && <tr><td colSpan={podeEditar ? 7 : 6} className="muted">Nenhum item nesta categoria.</td></tr>}
                  </tbody>
                </table>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {aba === 'estoque' && (
        <div className="card">
          <table>
            <thead><tr><th>Item</th><th>Tipo</th><th>Qtd</th></tr></thead>
            <tbody>
              {ficha.estoque.map((item) => (
                <tr key={item.id}>
                  <td>{podeEditar ? <input value={item.nome} onChange={(e) => gravar({ estoque: ficha.estoque.map((x) => x.id === item.id ? { ...x, nome: e.target.value } : x) })} /> : item.nome}</td>
                  <td>{item.tipo === 'fixo' ? 'Equipamento fixo' : 'Insumo'}</td>
                  <td>{podeEditar ? <input type="number" value={item.quantidade} onChange={(e) => gravar({ estoque: ficha.estoque.map((x) => x.id === item.id ? { ...x, quantidade: Number(e.target.value) } : x) })} /> : item.quantidade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {aba === 'manutencao' && (
        <div className="card stack">
          {ficha.manutencao.map((item) => (
            <div key={item.id} className="suggest">
              <strong>{item.titulo}</strong>
              <div className="muted">{item.tipo} · {item.status} · {item.data}</div>
            </div>
          ))}
          {podeEditar && <button className="btn secondary" type="button" onClick={() => gravar({ manutencao: [...ficha.manutencao, { id: crypto.randomUUID(), titulo: 'Novo chamado', tipo: 'chamado', status: 'Aberto', data: '2027-08-18' }] })}>Novo chamado</button>}
        </div>
      )}
      {aba === 'mobiliario' && (
        <div className="card stack">
          {ficha.mobiliario.map((item) => (
            <div key={item.id} className="grid-2">
              <div className="field"><label>Layout</label><input disabled={!podeEditar} value={item.nome} onChange={(e) => gravar({ mobiliario: ficha.mobiliario.map((x) => x.id === item.id ? { ...x, nome: e.target.value } : x) })} /></div>
              <div className="field"><label>ONET</label><input disabled={!podeEditar} value={item.onet} onChange={(e) => gravar({ mobiliario: ficha.mobiliario.map((x) => x.id === item.id ? { ...x, onet: e.target.value } : x) })} /></div>
              <div className="field"><label>Mesas</label><input disabled={!podeEditar} type="number" value={item.mesas} onChange={(e) => gravar({ mobiliario: ficha.mobiliario.map((x) => x.id === item.id ? { ...x, mesas: Number(e.target.value) } : x) })} /></div>
              <div className="field"><label>Cadeiras</label><input disabled={!podeEditar} type="number" value={item.cadeiras} onChange={(e) => gravar({ mobiliario: ficha.mobiliario.map((x) => x.id === item.id ? { ...x, cadeiras: Number(e.target.value) } : x) })} /></div>
            </div>
          ))}
        </div>
      )}
      {aba === 'relatorios' && (
        <div className="card stack">
          {ficha.relatorios.map((item) => (
            <div key={item.id}><strong>{item.data} · {item.tipo}</strong><div className="muted">{item.texto}</div></div>
          ))}
        </div>
      )}
    </div>
  )
}
