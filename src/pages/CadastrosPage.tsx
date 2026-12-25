import { useState } from 'react'
import { catalogs } from '../data/catalogs'
import { GUIAS_APP, PAPEL_LABEL, type GuiaApp, type ModeloInformativo, type Papel, type Pessoa } from '../types'
import { adicionarPessoa, atualizarModelo, atualizarPessoa, colocarEmFerias, restaurarFerias, revogarAcesso, setBuffers } from '../services/store'
import { rotuloAcesso, statusDe } from '../lib/acessosEquipe'
import { useAppState, useSessao } from '../hooks/useStore'
import { podeVerCadastros } from '../lib/permissions'
import { horarioPadraoBase } from '../lib/jornada'
import { guiasPadrao } from '../lib/acesso'
import { HorarioPadraoEditor } from '../components/HorarioPadraoEditor'

const DESCRICAO_GUIA: Record<GuiaApp, string> = {
  solicitar: 'Enviar e acompanhar pedidos de evento.',
  fila: 'Ver a fila e o andamento dos eventos.',
  agenda: 'Consultar a agenda dos espaços.',
  escala: 'Ver a escala da equipe.',
  locais: 'Abrir fichas técnicas dos espaços.',
  formaturas: 'Acompanhar formaturas designadas.',
  grandes: 'Acompanhar grandes eventos designados.',
  relatorios: 'Consultar relatórios do setor.',
  cadastros: 'Gerir acessos da equipe.',
}

export function CadastrosPage() {
  const state = useAppState()
  const sessao = useSessao()
  const [aba, setAba] = useState<'equipe' | 'acessos' | 'delegacao' | 'tipos' | 'modelos'>('equipe')
  const [editando, setEditando] = useState<Pessoa | null>(null)
  const [acessoId, setAcessoId] = useState<string | null>(null)
  const [feriasId, setFeriasId] = useState<string | null>(null)
  const [feriasInicio, setFeriasInicio] = useState('')
  const [feriasFim, setFeriasFim] = useState('')
  const [delegadoId, setDelegadoId] = useState('')
  const [desligarId, setDesligarId] = useState<string | null>(null)
  const [novoEmail, setNovoEmail] = useState('')
  const [novoNome, setNovoNome] = useState('')
  const [novoPapel, setNovoPapel] = useState<Papel>('produtor')
  const acesso = state.pessoas.find((p) => p.id === acessoId) ?? null
  if (!podeVerCadastros(sessao)) return <p data-testid="acesso-gestao-bloqueado">Acesso restrito à Coordenação e acima.</p>

  function toggleGuia(pessoa: Pessoa, guia: GuiaApp) {
    const atual = pessoa.guiasLiberadas.includes(guia)
      ? pessoa.guiasLiberadas.filter((g) => g !== guia)
      : [...pessoa.guiasLiberadas, guia]
    atualizarPessoa(pessoa.id, { guiasLiberadas: atual })
  }

  return (
    <div className="stack" data-testid="pagina-gestao-acessos">
      <div>
        <h2>Gestão / Acessos</h2>
        <p className="muted">Área restrita à Coordenação e acima. Libere guias e permissões com nomes claros para a equipe.</p>
      </div>
      <div className="kpi-grid">
        <div className="kpi"><span className="muted">Equipe</span><strong>{catalogs.equipe.filter((p) => p.papel !== 'solicitante' && p.papel !== 'gestao_academica').length}</strong></div>
        <div className="kpi"><span className="muted">Locais</span><strong>{catalogs.locais.length}</strong></div>
        <div className="kpi"><span className="muted">Cursos</span><strong>{catalogs.cursos.length}</strong></div>
        <div className="kpi"><span className="muted">Feriados 2027</span><strong>{catalogs.feriados.length}</strong></div>
      </div>

      <div className="row">
        <button className={`btn ${aba === 'equipe' ? '' : 'secondary'}`} type="button" onClick={() => setAba('equipe')}>Equipe</button>
        <button className={`btn ${aba === 'acessos' ? '' : 'secondary'}`} type="button" onClick={() => setAba('acessos')}>Acessos da Equipe</button>
        <button className={`btn ${aba === 'delegacao' ? '' : 'secondary'}`} type="button" onClick={() => setAba('delegacao')}>Delegação</button>
        <button className={`btn ${aba === 'tipos' ? '' : 'secondary'}`} type="button" onClick={() => setAba('tipos')}>Tipos e buffers</button>
        <button className={`btn ${aba === 'modelos' ? '' : 'secondary'}`} type="button" onClick={() => setAba('modelos')}>Modelos de Informativo</button>
      </div>

      {aba === 'equipe' && (
        <div className="card">
          <h2>Equipe e horário padrão</h2>
          <p className="muted">Equipe real de SL e POA, com jornada, intervalo editável e observação funcional.</p>
          <table>
            <thead><tr><th>Nome</th><th>Campus</th><th>Papel</th><th>Jornada</th><th>Observação</th><th></th></tr></thead>
            <tbody>
              {state.pessoas.filter((p) => p.papel !== 'solicitante' && p.papel !== 'gestao_academica').map((p) => (
                <tr key={p.id}>
                  <td>{p.nome}</td>
                  <td>{p.campus}</td>
                  <td>{PAPEL_LABEL[p.papel]}</td>
                  <td>{p.horarioPadrao.jornada} · {p.horarioPadrao.intervaloMin} min</td>
                  <td className="muted">{p.observacaoFuncional || '—'}</td>
                  <td><button className="btn secondary" type="button" onClick={() => setEditando(p)}>Horários</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'acessos' && (
        <div className="card stack" data-testid="acessos-equipe">
          <h2>Acessos da Equipe</h2>
          <p className="muted">Cadastre pelo e-mail institucional e marque as guias liberadas. Quem entra pela Intranet sem cadastro vê só Solicitar.</p>
          {sessao.gerenciaAcessos || sessao.papel === 'coordenador' ? (
            <>
              <div className="grid-3">
                <div className="field"><label>E-mail institucional</label><input value={novoEmail} onChange={(e) => setNovoEmail(e.target.value)} placeholder="nome@unisinos.br" /></div>
                <div className="field"><label>Nome</label><input value={novoNome} onChange={(e) => setNovoNome(e.target.value)} /></div>
                <div className="field">
                  <label>Papel</label>
                  <select value={novoPapel} onChange={(e) => setNovoPapel(e.target.value as Papel)}>
                    {Object.entries(PAPEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <button className="btn" type="button" onClick={() => {
                if (!novoEmail.includes('@') || !novoNome.trim()) return
                const id = `eq-${crypto.randomUUID().slice(0, 8)}`
                adicionarPessoa({
                  id,
                  nome: novoNome.trim(),
                  apelido: novoNome.trim().split(' ')[0],
                  email: novoEmail.trim().toLowerCase(),
                  papel: novoPapel,
                  perfilPlanner: PAPEL_LABEL[novoPapel],
                  campus: 'Ambos',
                  ativo: true,
                  podeCriar: novoPapel !== 'tecnico' && novoPapel !== 'solicitante',
                  podeEditar: novoPapel !== 'tecnico' && novoPapel !== 'solicitante',
                  podeDefinirProdutor: novoPapel === 'coordenador',
                  podeGerirEscala: novoPapel === 'coordenador' || novoPapel === 'responsavel_escala',
                  horarioPadrao: horarioPadraoBase(novoPapel === 'tecnico' ? '6h' : '8h'),
                  guiasLiberadas: guiasPadrao(novoPapel),
                  gerenciaAcessos: novoPapel === 'coordenador',
                  podeTriar: novoPapel === 'coordenador' || novoPapel === 'produtor',
                  statusAcesso: 'ativo',
                })
                setNovoEmail('')
                setNovoNome('')
                setAcessoId(id)
              }}>Cadastrar acesso</button>
              <table>
                <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Acesso</th><th></th></tr></thead>
                <tbody>
                  {state.pessoas.map((p) => (
                    <tr key={p.id}>
                      <td>{p.nome}</td>
                      <td>{p.email}</td>
                      <td>{PAPEL_LABEL[p.papel]}</td>
                      <td>{rotuloAcesso(p, state.pessoas) ?? `${p.guiasLiberadas.length} guias`}</td>
                      <td>
                        <div className="row">
                          <button className="btn secondary" type="button" onClick={() => setAcessoId(p.id)}>Editar</button>
                          {statusDe(p) === 'ferias' ? (
                            <button className="btn secondary" type="button" onClick={() => restaurarFerias(p.id)}>Encerrar férias / Restaurar</button>
                          ) : statusDe(p) !== 'desligado' && p.papel !== 'solicitante' ? (
                            <button className="btn secondary" type="button" onClick={() => { setFeriasId(p.id); setFeriasInicio(''); setFeriasFim(''); setDelegadoId('') }}>Férias</button>
                          ) : null}
                          {statusDe(p) !== 'desligado' && p.papel !== 'solicitante' && (
                            <button className="btn secondary" type="button" onClick={() => setDesligarId(p.id)}>Desligamento</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : <p>Somente quem gerencia acessos pode alterar esta lista.</p>}
        </div>
      )}

      {aba === 'delegacao' && (
        <div className="card">
          <h2>Delegação: quem define o Produtor Responsável</h2>
          <p className="muted">O Coordenador escolhe quais membros podem atuar na fila Aguardando Produtor(a).</p>
          <table>
            <thead><tr><th>Nome</th><th>Papel</th><th>Campus</th><th>Pode definir produtor</th><th>Gere escala</th></tr></thead>
            <tbody>
              {state.pessoas.filter((p) => p.papel !== 'solicitante').map((p) => (
                <tr key={p.id}>
                  <td>{p.nome}</td>
                  <td>{PAPEL_LABEL[p.papel]}</td>
                  <td>{p.campus}</td>
                  <td>
                    <input type="checkbox" checked={p.podeDefinirProdutor} onChange={(e) => atualizarPessoa(p.id, { podeDefinirProdutor: e.target.checked })} />
                  </td>
                  <td>
                    <input type="checkbox" checked={p.podeGerirEscala} onChange={(e) => atualizarPessoa(p.id, { podeGerirEscala: e.target.checked })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'tipos' && (
        <>
          <div className="card row">
            <div className="field">
              <label>Buffer de montagem (min)</label>
              <input type="number" value={state.bufferMontagemMin} onChange={(e) => setBuffers(Number(e.target.value), state.bufferDesmontagemMin)} />
            </div>
            <div className="field">
              <label>Buffer de desmontagem (min)</label>
              <input type="number" value={state.bufferDesmontagemMin} onChange={(e) => setBuffers(state.bufferMontagemMin, Number(e.target.value))} />
            </div>
          </div>
          <div className="card">
            <h2>Tipos e regra de Centro de Custo</h2>
            <table>
              <thead><tr><th>Tipo</th><th>Aprovação</th><th>Atenção padrão</th></tr></thead>
              <tbody>
                {catalogs.tipos.map((t) => (
                  <tr key={t.id}>
                    <td>{t.nome}</td>
                    <td>{t.aprovacao === 'gestao_academica' ? 'Gestão Acadêmica informa o CC' : 'Solicitante informa CC e aprovador'}</td>
                    <td>{t.nivelAtencaoPadrao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {aba === 'modelos' && (
        <div className="card stack" data-testid="modelos-informativo">
          <h2>Modelos de Informativo</h2>
          <p className="muted">Variáveis: {'{{titulo}}'}, {'{{data}}'}, {'{{horario}}'}, {'{{local}}'}, {'{{solicitante}}'}, {'{{centro_custo}}'}, {'{{produtor}}'}.</p>
          {state.modelosInformativo.map((m) => (
            <ModeloEditor key={m.id} modelo={m} />
          ))}
        </div>
      )}

      {editando && (
        <>
          <div className="drawer-backdrop" onClick={() => setEditando(null)} />
          <div className="modal">
            <HorarioPadraoEditor pessoa={state.pessoas.find((p) => p.id === editando.id) ?? editando} onClose={() => setEditando(null)} />
          </div>
        </>
      )}

      {feriasId && (
        <>
          <div className="drawer-backdrop" onClick={() => setFeriasId(null)} />
          <div className="modal stack" data-testid="ferias-acesso">
            <h2>Férias</h2>
            <p className="muted">O acesso operacional fica pausado. As permissões críticas podem ser delegadas durante o período.</p>
            <div className="grid-2">
              <div className="field"><label>Início</label><input type="date" value={feriasInicio} onChange={(e) => setFeriasInicio(e.target.value)} /></div>
              <div className="field"><label>Fim</label><input type="date" value={feriasFim} onChange={(e) => setFeriasFim(e.target.value)} /></div>
            </div>
            <div className="field">
              <label>Delegar temporariamente para</label>
              <select value={delegadoId} onChange={(e) => setDelegadoId(e.target.value)}>
                <option value="">Selecione</option>
                {state.pessoas.filter((p) => p.id !== feriasId && p.papel !== 'solicitante' && statusDe(p) === 'ativo').map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
            </div>
            <div className="row">
              <button className="btn" type="button" onClick={() => {
                if (!feriasInicio || !feriasFim || !delegadoId) return
                colocarEmFerias(feriasId, { inicio: feriasInicio, fim: feriasFim, delegadoParaId: delegadoId })
                setFeriasId(null)
              }}>Confirmar férias</button>
              <button className="btn secondary" type="button" onClick={() => setFeriasId(null)}>Cancelar</button>
            </div>
          </div>
        </>
      )}

      {desligarId && (
        <>
          <div className="drawer-backdrop" onClick={() => setDesligarId(null)} />
          <div className="modal stack" data-testid="desligar-acesso">
            <h2>Desligamento</h2>
            <p>Revogar agora todo o acesso e todas as guias de <strong>{state.pessoas.find((p) => p.id === desligarId)?.nome}</strong>? O histórico nos eventos permanece.</p>
            <div className="row">
              <button className="btn alert" type="button" onClick={() => { revogarAcesso(desligarId); setDesligarId(null) }}>Confirmar desligamento</button>
              <button className="btn secondary" type="button" onClick={() => setDesligarId(null)}>Cancelar</button>
            </div>
          </div>
        </>
      )}

      {acesso && (
        <>
          <div className="drawer-backdrop" onClick={() => setAcessoId(null)} />
          <div className="modal stack" data-testid="editar-acesso">
            <h2>{acesso.nome}</h2>
            <p className="muted">{acesso.email} · {acesso.campus}</p>
            {acesso.observacaoFuncional && <p className="muted">{acesso.observacaoFuncional}</p>}
            <div className="field">
              <label>Nome</label>
              <input value={acesso.nome} onChange={(e) => atualizarPessoa(acesso.id, { nome: e.target.value, apelido: e.target.value.split(' ')[0] })} />
            </div>
            <div className="field">
              <label>E-mail institucional</label>
              <input value={acesso.email} onChange={(e) => atualizarPessoa(acesso.id, { email: e.target.value })} />
            </div>
            <div className="field">
              <label>Campus</label>
              <select value={acesso.campus} onChange={(e) => atualizarPessoa(acesso.id, { campus: e.target.value as Pessoa['campus'] })}>
                <option>SL</option>
                <option>POA</option>
                <option>Ambos</option>
                <option>Online</option>
                <option>Fora da sede</option>
              </select>
            </div>
            <div className="field">
              <label>Mínimo de domingos de folga/mês (CLT)</label>
              <input
                type="number"
                min={0}
                max={5}
                data-testid="min-domingos-folga"
                value={acesso.minDomingosFolgaMes ?? (acesso.sexo === 'F' ? 2 : 1)}
                onChange={(e) => atualizarPessoa(acesso.id, { minDomingosFolgaMes: Number(e.target.value) })}
              />
              <span className="help">Padrão CLT: 1 domingo/mês para homens e 2 para mulheres.</span>
            </div>
            {statusDe(acesso) !== 'ativo' && <p className="muted">{rotuloAcesso(acesso, state.pessoas)}. As guias voltam ao encerrar férias ou permanecem revogadas após o desligamento.</p>}
            <div className="stack" data-testid="guias-liberadas">
              <strong>Guias liberadas</strong>
              <p className="muted">Marque as telas que esta pessoa pode abrir no menu.</p>
              {GUIAS_APP.filter((g) => g.id !== 'cadastros').map((g) => (
                <label key={g.id} className="permissao-linha">
                  <input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={acesso.guiasLiberadas.includes(g.id)} onChange={() => toggleGuia(state.pessoas.find((p) => p.id === acesso.id) ?? acesso, g.id)} />
                  <span>
                    <strong>{g.label}</strong>
                    <span className="muted">{DESCRICAO_GUIA[g.id]}</span>
                  </span>
                </label>
              ))}
              <p className="muted">Gestão / Acessos fica somente com a Coordenação e acima.</p>
            </div>
            <div className="stack" data-testid="permissoes-acesso">
              <strong>Permissões</strong>
              <p className="muted">Defina o que a pessoa pode fazer além de abrir as guias.</p>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={acesso.gerenciaAcessos} onChange={(e) => atualizarPessoa(acesso.id, { gerenciaAcessos: e.target.checked })} /><span><strong>Gerenciar acessos da equipe</strong><span className="muted">Pode cadastrar pessoas e revisar esta lista. A tela de Gestão continua restrita à Coordenação.</span></span></label>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={acesso.podeDefinirProdutor} onChange={(e) => atualizarPessoa(acesso.id, { podeDefinirProdutor: e.target.checked })} /><span><strong>Definir produtor responsável</strong><span className="muted">Pode escolher quem planeja o evento na fila Aguardando Produtor(a).</span></span></label>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={acesso.podeTriar} onChange={(e) => atualizarPessoa(acesso.id, { podeTriar: e.target.checked })} /><span><strong>Fazer triagem dos pedidos</strong><span className="muted">Pode iniciar a triagem e conferir data, local e custos.</span></span></label>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={Boolean(acesso.podeVerBh)} onChange={(e) => atualizarPessoa(acesso.id, { podeVerBh: e.target.checked })} /><span><strong>Ver banco de horas</strong><span className="muted">Pode consultar o saldo estimado de horas da equipe.</span></span></label>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={Boolean(acesso.organizaEscala)} onChange={(e) => atualizarPessoa(acesso.id, { organizaEscala: e.target.checked, podeGerirEscala: e.target.checked || acesso.podeGerirEscala, podeVerBh: e.target.checked ? true : acesso.podeVerBh })} /><span><strong>Organizar a escala</strong><span className="muted">Pode montar e ajustar a escala da equipe.</span></span></label>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={Boolean(acesso.designadoFormaturas)} onChange={(e) => atualizarPessoa(acesso.id, { designadoFormaturas: e.target.checked })} /><span><strong>Cuidar de formaturas</strong><span className="muted">Pode abrir a guia Formaturas e acompanhar a colação.</span></span></label>
              <label className="permissao-linha"><input type="checkbox" disabled={statusDe(acesso) !== 'ativo'} checked={Boolean(acesso.designadoGrandesEventos)} onChange={(e) => atualizarPessoa(acesso.id, { designadoGrandesEventos: e.target.checked })} /><span><strong>Cuidar de grandes eventos</strong><span className="muted">Pode abrir a guia Grandes Eventos e acompanhar orçamentos e RMs.</span></span></label>
            </div>
            <button className="btn" type="button" onClick={() => setAcessoId(null)}>Fechar</button>
          </div>
        </>
      )}
    </div>
  )
}

function ModeloEditor({ modelo }: { modelo: ModeloInformativo }) {
  return (
    <div className="suggest stack">
      <strong>{modelo.nome}</strong>
      <div className="field">
        <label>Assunto</label>
        <input value={modelo.assunto} onChange={(e) => atualizarModelo(modelo.id, { assunto: e.target.value })} />
      </div>
      <div className="field">
        <label>Corpo</label>
        <textarea rows={4} value={modelo.corpo} onChange={(e) => atualizarModelo(modelo.id, { corpo: e.target.value })} />
      </div>
    </div>
  )
}
