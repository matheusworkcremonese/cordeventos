import { useEffect, useState } from 'react'
import { limparRascunho, salvarRascunho, lerRascunho } from '../lib/intranetSession'
import { catalogs } from '../data/catalogs'
import { locaisParaEquipe } from '../data/locaisInfo'
import { AJUDA_FORNECEDORES } from '../lib/fornecedores'
import { montarSolicitacaoExterna, totalPublicoExterno, validarPedidoExterno, type PedidoExterno } from '../lib/solicitacaoExterna'
import { capacidadeDoLocal } from '../lib/publicoEvento'
import { proximoProtocolo, salvarSolicitacao } from '../services/store'
import { AvisoAntecedencia } from '../components/AvisoAntecedencia'
import { PainelPublico } from '../components/PainelPublico'
import { PreviaLocal } from '../components/PreviaLocal'
import { ResumoAntesEnviar } from '../components/ResumoAntesEnviar'
import type { Formato } from '../types'

const VAZIO: PedidoExterno = {
  empresa: '',
  responsavel: '',
  telefone: '',
  email: '',
  campus: 'SL',
  espaco: '',
  data: '',
  horaInicio: '',
  horaFim: '',
  publico: '',
  publicoInterno: '',
  formato: 'Presencial',
  montagem: false,
  montagemDetalhe: '',
  fornecedores: '',
  fornecedorEmpresa: '',
  fornecedorFuncionarios: '',
  fornecedorCpfCnpj: '',
  fornecedorHorario: '',
  coffee: false,
  observacoes: '',
}

export function ExternoPage() {
  const [pedido, setPedido] = useState<PedidoExterno>(() => {
    const salvo = lerRascunho('externo')?.dados as PedidoExterno | undefined
    return salvo ? { ...VAZIO, ...salvo } : VAZIO
  })
  const [erro, setErro] = useState('')
  const [protocolo, setProtocolo] = useState('')

  useEffect(() => {
    if (!protocolo) salvarRascunho('externo', '/externo', pedido)
  }, [pedido, protocolo])
  const localEscolhido = catalogs.locais.find((l) => l.nome === pedido.espaco)
  const capacidade = capacidadeDoLocal(localEscolhido)
  const total = totalPublicoExterno(pedido)

  function set<K extends keyof PedidoExterno>(chave: K, valor: PedidoExterno[K]) {
    setPedido((prev) => ({ ...prev, [chave]: valor }))
  }

  function enviar() {
    const falha = validarPedidoExterno(pedido)
    if (falha) { setErro(falha); return }
    const sol = montarSolicitacaoExterna(pedido, proximoProtocolo())
    salvarSolicitacao(sol)
    limparRascunho('externo')
    setProtocolo(sol.protocolo)
  }

  if (protocolo) {
    return (
      <div className="card stack" data-testid="externo-enviado">
        <h2>Pedido recebido</h2>
        <p>Protocolo <strong>{protocolo}</strong>. A equipe de Eventos fará a triagem e retorna pelo e-mail informado.</p>
        <button className="btn" type="button" onClick={() => { setProtocolo(''); setPedido(VAZIO) }}>Nova solicitação</button>
      </div>
    )
  }

  return (
    <div className="stack" data-testid="porta-externo">
      <div className="notice">
        <strong>Solicitação externa</strong>
        <div>Locação e eventos de empresas ou instituições fora da Unisinos. A equipe analisa o pedido e retorna por e-mail.</div>
      </div>
      <div className="card grid-2">
        <div className="field"><label htmlFor="empresa">Empresa / instituição *</label><input id="empresa" value={pedido.empresa} onChange={(e) => set('empresa', e.target.value)} /></div>
        <div className="field"><label htmlFor="responsavel">Responsável *</label><input id="responsavel" value={pedido.responsavel} onChange={(e) => set('responsavel', e.target.value)} /></div>
        <div className="field"><label htmlFor="telefone">Telefone *</label><input id="telefone" value={pedido.telefone} onChange={(e) => set('telefone', e.target.value)} /></div>
        <div className="field"><label htmlFor="email">E-mail *</label><input id="email" type="email" value={pedido.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div className="field">
          <label htmlFor="campus">Campus *</label>
          <select id="campus" value={pedido.campus} onChange={(e) => set('campus', e.target.value as 'SL' | 'POA')}>
            <option value="SL">São Leopoldo</option>
            <option value="POA">Porto Alegre</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="espaco">Espaço pretendido *</label>
          <select id="espaco" value={pedido.espaco} onChange={(e) => set('espaco', e.target.value)}>
            <option value="">Selecione</option>
            {locaisParaEquipe(catalogs.locais).filter((l) => (l.campus === pedido.campus || l.campus === 'Ambos') && l.capacidade >= 30).map((l) => (
              <option key={l.id} value={l.nome}>{l.nome}</option>
            ))}
          </select>
          {localEscolhido && <PreviaLocal local={localEscolhido} />}
        </div>
        <div className="field">
          <label htmlFor="data">Data *</label>
          <input id="data" type="date" value={pedido.data} onChange={(e) => set('data', e.target.value)} />
        </div>
        <AvisoAntecedencia datas={[pedido.data]} />
        <div className="field"><label htmlFor="horaInicio">Início *</label><input id="horaInicio" type="time" value={pedido.horaInicio} onChange={(e) => set('horaInicio', e.target.value)} /></div>
        <div className="field"><label htmlFor="horaFim">Término *</label><input id="horaFim" type="time" value={pedido.horaFim} onChange={(e) => set('horaFim', e.target.value)} /></div>
        <div className="field">
          <label htmlFor="publico">Público externo *</label>
          <input id="publico" type="number" value={pedido.publico === '' ? '' : pedido.publico} onChange={(e) => set('publico', e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="publicoInterno">Público interno</label>
          <input id="publicoInterno" type="number" value={pedido.publicoInterno === '' || pedido.publicoInterno === undefined ? '' : pedido.publicoInterno} onChange={(e) => set('publicoInterno', e.target.value === '' ? '' : Number(e.target.value))} />
          <span className="help">Opcional. Se não houver público interno, deixe em branco (será considerado 0).</span>
        </div>
        <PainelPublico total={total} capacidade={capacidade} />
        <div className="field">
          <label htmlFor="formato">Formato *</label>
          <select id="formato" value={pedido.formato} onChange={(e) => set('formato', e.target.value as Formato)}>
            <option>Presencial</option>
            <option>Online</option>
            <option>Híbrido</option>
          </select>
        </div>
        <label className="field" style={{ gridColumn: '1 / -1' }}>
          <span><input type="checkbox" checked={pedido.montagem} onChange={(e) => set('montagem', e.target.checked)} /> Precisa de montagem</span>
        </label>
        {pedido.montagem && (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="montagemDetalhe">Detalhe da montagem</label>
            <input id="montagemDetalhe" value={pedido.montagemDetalhe} onChange={(e) => set('montagemDetalhe', e.target.value)} />
          </div>
        )}
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <strong>Fornecedores</strong>
          <span className="help">{AJUDA_FORNECEDORES}</span>
        </div>
        <div className="field"><label htmlFor="fornecedorEmpresa">Empresa</label><input id="fornecedorEmpresa" value={pedido.fornecedorEmpresa ?? ''} onChange={(e) => set('fornecedorEmpresa', e.target.value)} /></div>
        <div className="field"><label htmlFor="fornecedorFuncionarios">Funcionários / equipe</label><input id="fornecedorFuncionarios" value={pedido.fornecedorFuncionarios ?? ''} onChange={(e) => set('fornecedorFuncionarios', e.target.value)} /></div>
        <div className="field"><label htmlFor="fornecedorCpfCnpj">CPF ou CNPJ</label><input id="fornecedorCpfCnpj" value={pedido.fornecedorCpfCnpj ?? ''} onChange={(e) => set('fornecedorCpfCnpj', e.target.value)} /></div>
        <div className="field"><label htmlFor="fornecedorHorario">Horário previsto de chegada</label><input id="fornecedorHorario" value={pedido.fornecedorHorario ?? ''} onChange={(e) => set('fornecedorHorario', e.target.value)} /></div>
        <label className="field" style={{ gridColumn: '1 / -1' }}>
          <span><input type="checkbox" checked={pedido.coffee} onChange={(e) => set('coffee', e.target.checked)} /> Coffee break</span>
        </label>
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="observacoes">Observações</label>
          <textarea id="observacoes" rows={3} value={pedido.observacoes} onChange={(e) => set('observacoes', e.target.value)} />
        </div>
      </div>
      <ResumoAntesEnviar
        linhas={[
          ['Local', `${pedido.espaco || '—'}${capacidade ? ` · ${capacidade} lugares` : ''}`],
          ['Data / horário', `${pedido.data || '—'} · ${pedido.horaInicio || '—'} às ${pedido.horaFim || '—'}`],
          ['Público total', String(total)],
          ['Vínculo externo', pedido.empresa || '—'],
        ]}
        passos={[
          'O protocolo é gerado e o pedido entra em Triagem.',
          'A equipe de Eventos confirma a disponibilidade do espaço e encaminha orçamento ou contratação quando isso se aplicar.',
          'Você recebe o retorno por e-mail com a confirmação e o produtor responsável.',
        ]}
      />
      {erro && <div className="badge red">{erro}</div>}
      <button className="btn" type="button" onClick={enviar}>Enviar solicitação externa</button>
    </div>
  )
}
