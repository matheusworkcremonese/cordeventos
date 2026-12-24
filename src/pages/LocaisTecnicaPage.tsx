import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { catalogs, localPorId } from '../data/catalogs'
import { fichaLocalPadrao, infoDoLocal, locaisParaEquipe } from '../data/locaisInfo'
import { podeEditarAbaLocal, podeVerLocaisTecnica } from '../lib/visibilidade'
import { atualizarFichaLocal } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import type { AbaLocalTecnica, FichaLocal } from '../types'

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
  const [campus, setCampus] = useState('')
  const locais = useMemo(() => locaisParaEquipe(catalogs.locais)
    .filter((l) => l.capacidade >= 30)
    .filter((l) => !campus || l.campus === campus || l.campus === 'Ambos')
    .filter((l) => !busca || l.nome.toLowerCase().includes(busca.toLowerCase())), [busca, campus])

  if (!podeVerLocaisTecnica(sessao)) return <p>Acesso restrito à equipe técnica, produção e coordenação.</p>

  if (localId) {
    const local = localPorId(localId) ?? catalogs.locais.find((l) => l.id === localId)
    if (!local) return <p>Local não encontrado.</p>
    return <FichaLocalView localId={local.id} onVoltar={() => navigate('/locais')} />
  }

  return (
    <div className="stack" data-testid="locais-tecnica">
      <div className="row">
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar local" />
        <select value={campus} onChange={(e) => setCampus(e.target.value)}>
          <option value="">Campus</option>
          <option value="SL">SL</option>
          <option value="POA">POA</option>
        </select>
      </div>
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

  function gravar(patch: Partial<FichaLocal>) {
    atualizarFichaLocal(localId, { ...ficha, ...patch })
  }

  return (
    <div className="stack" data-testid="ficha-local">
      <button className="btn secondary" type="button" onClick={onVoltar}>Voltar aos locais</button>
      <div className="local-hero">
        <img className="local-foto" src={info.fotoUrl} alt={`Foto de ${local.nome}`} />
        <div>
          <h2>{local.nome}</h2>
          <p className="muted">{local.campus} · {local.capacidade} lugares</p>
          <p>{info.descricao}</p>
          {podeFoto && (
            <div className="grid-2">
              <div className="field"><label>URL da foto</label><input value={ficha.fotoUrl ?? ''} onChange={(e) => gravar({ fotoUrl: e.target.value })} /></div>
              <div className="field"><label>Enviar foto</label><input type="file" accept="image/*" onChange={(e) => {
                const arquivo = e.target.files?.[0]
                if (!arquivo) return
                const leitor = new FileReader()
                leitor.onload = () => gravar({ fotoUrl: String(leitor.result || '') })
                leitor.readAsDataURL(arquivo)
              }} /></div>
              <div className="field" style={{ gridColumn: '1 / -1' }}><label>Descrição</label><textarea rows={2} value={ficha.descricao ?? ''} onChange={(e) => gravar({ descricao: e.target.value })} /></div>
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
        <div className="card">
          <textarea rows={5} disabled={!podeEditar} value={ficha.rider} onChange={(e) => gravar({ rider: e.target.value })} />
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
