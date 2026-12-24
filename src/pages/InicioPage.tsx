import { useEffect, useMemo, useState } from 'react'
import { DetailDrawer } from '../components/DetailDrawer'
import { formatDateBR } from '../lib/dates'
import {
  alertasHome,
  carregarLembretes,
  eventosOperacao,
  eventosProdutor,
  eventosSemOperacaoProximaSemana,
  feriasAtivas,
  filaAguardandoProdutor,
  indicadoresHome,
  minhaEscalaSemana,
  pendenciasDoProdutor,
  salvarLembretes,
  type LembreteGestao,
} from '../lib/homeDados'
import {
  WIDGET_HOME_LABEL,
  alternarWidget,
  carregarLayoutHome,
  definirColunas,
  definirTamanhoWidget,
  layoutPersonalizado,
  moverWidget,
  restaurarLayoutHome,
  salvarLayoutHome,
  widgetsVisiveis,
  type ColunasHome,
  type HomeLayoutSalvo,
} from '../lib/homeLayout'
import { STATUS_LABEL, type Solicitacao } from '../types'
import { useAppState, useSessao } from '../hooks/useStore'
import { podeCriarEventoDireto, podeVerBh, AVISO_BH_TOTVS } from '../lib/visibilidade'
import { alertasDoEvento } from '../services/alerts'
import { useNavigate } from 'react-router-dom'
import { eventoNoCampus } from '../lib/campusPreferencia'
import { SeletorCampus } from '../components/SeletorCampus'
import { useCampusPreferido } from '../hooks/useCampusPreferido'

export function InicioPage() {
  const state = useAppState()
  const sessao = useSessao()
  const [layout, setLayout] = useState<HomeLayoutSalvo>(() => carregarLayoutHome(sessao))
  const [personalizar, setPersonalizar] = useState(false)
  const [aberto, setAberto] = useState<Solicitacao | null>(null)
  const [lembretes, setLembretes] = useState<LembreteGestao[]>(() => carregarLembretes(sessao.id))
  const [novoLembrete, setNovoLembrete] = useState('')
  const navigate = useNavigate()
  const [campus, setCampus] = useCampusPreferido()
  const [alertasAbertos, setAlertasAbertos] = useState(false)
  const visiveis = widgetsVisiveis(layout)

  useEffect(() => {
    setLayout(carregarLayoutHome(sessao))
    setLembretes(carregarLembretes(sessao.id))
    setPersonalizar(false)
  }, [sessao.id])

  function gravar(proximo: HomeLayoutSalvo) {
    setLayout(proximo)
    salvarLayoutHome(sessao.id, proximo)
  }

  const escala = useMemo(() => minhaEscalaSemana(sessao, state), [sessao, state])
  const solicitacoesCampus = useMemo(() => state.solicitacoes.filter((evento) => eventoNoCampus(evento, campus)), [state.solicitacoes, campus])
  const operacao = useMemo(() => eventosOperacao(sessao, solicitacoesCampus), [sessao, solicitacoesCampus])
  const produtor = useMemo(() => eventosProdutor(sessao, solicitacoesCampus), [sessao, solicitacoesCampus])
  const pendencias = useMemo(() => pendenciasDoProdutor(sessao, solicitacoesCampus), [sessao, solicitacoesCampus])
  const fila = useMemo(() => filaAguardandoProdutor(solicitacoesCampus), [solicitacoesCampus])
  const semOperacao = useMemo(() => eventosSemOperacaoProximaSemana({ ...state, solicitacoes: solicitacoesCampus }), [state, solicitacoesCampus])
  const alertas = useMemo(() => alertasHome({ ...state, solicitacoes: solicitacoesCampus }), [state, solicitacoesCampus])
  const indicadores = useMemo(() => indicadoresHome(solicitacoesCampus), [solicitacoesCampus])
  const ferias = feriasAtivas(state.pessoas)

  return (
    <div className="stack" data-testid="inicio-equipe">
      <div className="home-topo">
        <p className="muted">Olá, {sessao.apelido}. Estes são os recortes do seu dia.</p>
        <div className="acoes-pagina">
          {podeCriarEventoDireto(sessao) && <button className="btn" type="button" data-testid="novo-evento" onClick={() => navigate('/novo-evento')}>+ Novo Evento</button>}
          <button className="btn secondary" type="button" data-testid="personalizar-inicio" onClick={() => setPersonalizar(true)}>
            Personalizar Início
          </button>
          <SeletorCampus valor={campus} onChange={setCampus} />
        </div>
      </div>

      <div className={`home-grid cols-${layout.colunas}`} data-testid="home-grid" data-colunas={layout.colunas}>
        {visiveis.map((widget) => (
          <section key={widget} className={`card home-card ${layout.larguras[widget] === 'largo' && layout.colunas > 1 ? 'largo' : ''}`} data-testid={`widget-${widget}`}>
            <h2>{WIDGET_HOME_LABEL[widget]}</h2>
            {widget === 'minha_escala' && (
              <>
                <p className="muted">{escala.cincoxdois.label}{podeVerBh(sessao) ? ` · banco da semana ${escala.bancoSemana} · acumulado ${escala.bancoAcumulado}` : ''}</p>
                {podeVerBh(sessao) && <span className="badge" data-testid="aviso-bh-totvs">{AVISO_BH_TOTVS}</span>}
                <ul className="home-list">
                  {escala.dias.map((dia) => (
                    <li key={dia.data}>
                      <strong>{formatDateBR(dia.data)}</strong>
                      <span>{dia.horario}{dia.abrirLocal ? ' · Abrir local' : ''}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {widget === 'proximos_eventos_operacao' && (
              <ListaEventos
                itens={operacao}
                vazio="Nenhum evento próximo com você na operação."
                extra={(evento) => `Abertura ${evento.aberturaPortas || '—'} · Montagem ${evento.montagemInicio || '—'}${evento.horarioObservacao ? ` · ${evento.horarioObservacao}` : ''}`}
                onAbrir={setAberto}
              />
            )}
            {widget === 'meus_eventos_produtor' && (
              <ListaEventos
                itens={produtor}
                vazio="Nenhum evento sob sua produção."
                extra={(evento) => `${evento.ehFormatura ? 'Formatura · ' : ''}${STATUS_LABEL[evento.status]}`}
                onAbrir={setAberto}
              />
            )}
            {widget === 'pendencias_informativos' && (
              pendencias.length ? (
                <ul className="home-list">
                  {pendencias.map(({ evento, itens }) => (
                    <li key={evento.id}>
                      <button className="linkish" type="button" onClick={() => setAberto(evento)}>{evento.nomeEvento}</button>
                      <span>{itens.join(' · ')}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">Nenhuma pendência nos seus eventos.</p>
            )}
            {widget === 'fila_aguardando_produtor' && (
              <ListaEventos itens={fila} vazio="Nenhum evento aguardando produtor." extra={(evento) => `${formatDateBR(evento.data)} · ${evento.campus}`} onAbrir={setAberto} />
            )}
            {widget === 'escala_proxima_semana' && (
              <ListaEventos itens={semOperacao} vazio="A próxima semana já tem operação definida." extra={(evento) => `${formatDateBR(evento.data)} · ${evento.localNome}`} onAbrir={setAberto} />
            )}
            {widget === 'alertas_operacionais' && (
              alertas.length ? (
                <div className="stack" data-testid="alertas-inicio">
                  <div className="row">
                    {alertas.length > 3 && (
                      <span className="badge alertas-qtd" data-testid="alertas-inicio-quantidade">
                        {alertas.length} alertas{!alertasAbertos ? ` · +${alertas.length - 3} ocultos` : ''}
                      </span>
                    )}
                    {alertas.length > 3 && (
                      <button className="btn secondary" type="button" data-testid="expandir-alertas-inicio" onClick={() => setAlertasAbertos((v) => !v)}>
                        {alertasAbertos ? 'Minimizar' : 'Expandir / Minimizar'}
                      </button>
                    )}
                  </div>
                  <ul className="home-list">
                    {alertas.slice(0, alertasAbertos ? alertas.length : 3).map((alerta) => (
                      <li key={alerta.id}>
                        <strong>{alerta.titulo}</strong>
                        <span>{alerta.detalhe}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <p className="muted">Nenhum alerta ativo.</p>
            )}
            {widget === 'lembretes_gestao' && (
              <div className="stack">
                {ferias.map((pessoa) => (
                  <div key={pessoa.id} className="muted">
                    {pessoa.apelido} em férias
                    {pessoa.delegadoParaId ? ` · delegado para ${state.pessoas.find((p) => p.id === pessoa.delegadoParaId)?.apelido}` : ''}
                  </div>
                ))}
                <ul className="home-list">
                  {lembretes.map((item) => (
                    <li key={item.id}>
                      <strong>{item.texto}</strong>
                      <span>{formatDateBR(item.data)}</span>
                    </li>
                  ))}
                </ul>
                <div className="row">
                  <input value={novoLembrete} onChange={(e) => setNovoLembrete(e.target.value)} placeholder="Novo 1:1 ou aniversário" />
                  <button className="btn secondary" type="button" onClick={() => {
                    if (!novoLembrete.trim()) return
                    const proximo = [...lembretes, { id: crypto.randomUUID(), tipo: 'um_a_um' as const, texto: novoLembrete.trim(), data: '2027-08-18' }]
                    setLembretes(proximo)
                    salvarLembretes(sessao.id, proximo)
                    setNovoLembrete('')
                  }}>Adicionar</button>
                </div>
              </div>
            )}
            {widget === 'fila_fluxo_produtor' && (
              <ListaEventos
                itens={eventosProdutor(sessao, solicitacoesCampus)}
                vazio="Nenhum evento direcionado a você."
                extra={(evento) => {
                  const alertas = alertasDoEvento(evento, state.solicitacoes, state.bufferMontagemMin, state.bufferDesmontagemMin, { pessoas: state.pessoas, escala: state.escala })
                  return `${STATUS_LABEL[evento.status]}${alertas.length ? ` · ${alertas.length} alerta(s)` : ''}`
                }}
                onAbrir={setAberto}
              />
            )}
            {widget === 'resumo_indicadores' && (
              <div className="kpi-grid">
                <div className="kpi"><span className="muted">Eventos do mês</span><strong>{indicadores.mes}</strong></div>
                <div className="kpi"><span className="muted">SL</span><strong>{indicadores.sl}</strong></div>
                <div className="kpi"><span className="muted">POA</span><strong>{indicadores.poa}</strong></div>
                <div className="kpi"><span className="muted">Confirmados</span><strong>{indicadores.confirmados}</strong></div>
                <div className="kpi"><span className="muted">Conclusão</span><strong>{indicadores.conclusao}%</strong></div>
              </div>
            )}
          </section>
        ))}
      </div>

      {personalizar && (
        <>
          <div className="drawer-backdrop" onClick={() => setPersonalizar(false)} />
          <aside className="drawer stack" data-testid="painel-personalizar">
            <h2>Personalizar Início</h2>
            <p className="muted">Ative, oculte, reordene e escolha a grade. A escolha fica salva neste usuário.</p>
            <div className="field">
              <label htmlFor="home-colunas">Disposição do layout</label>
              <select
                id="home-colunas"
                data-testid="home-colunas"
                value={layout.colunas}
                onChange={(e) => gravar(definirColunas(layout, Number(e.target.value) as ColunasHome))}
              >
                <option value={2}>2 colunas</option>
                <option value={3}>3 colunas</option>
                <option value={4}>4 colunas</option>
                <option value={1}>Lista (1 coluna)</option>
              </select>
            </div>
            {layout.ordem.map((widget) => (
              <div key={widget} className="home-pref">
                <label>
                  <input
                    type="checkbox"
                    checked={!layout.ocultos.includes(widget)}
                    onChange={() => gravar(alternarWidget(layout, widget))}
                  />
                  {WIDGET_HOME_LABEL[widget]}
                </label>
                <div className="row">
                  <select
                    aria-label={`Tamanho de ${WIDGET_HOME_LABEL[widget]}`}
                    data-testid={`tamanho-${widget}`}
                    value={layout.larguras[widget] ?? 'normal'}
                    onChange={(e) => gravar(definirTamanhoWidget(layout, widget, e.target.value === 'largo' ? 'largo' : 'normal'))}
                  >
                    <option value="normal">Normal</option>
                    <option value="largo">Largo — 2 colunas</option>
                  </select>
                  <button className="btn secondary" type="button" onClick={() => gravar(moverWidget(layout, widget, -1))}>Subir</button>
                  <button className="btn secondary" type="button" onClick={() => gravar(moverWidget(layout, widget, 1))}>Descer</button>
                </div>
              </div>
            ))}
            <button className="btn secondary" type="button" onClick={() => {
              setLayout(restaurarLayoutHome(sessao))
            }}>Restaurar padrão do cargo</button>
            <button className="btn" type="button" onClick={() => setPersonalizar(false)}>Fechar</button>
            {layoutPersonalizado(sessao) && <p className="muted">Layout personalizado salvo.</p>}
          </aside>
        </>
      )}

      {aberto && <DetailDrawer item={aberto} onClose={() => setAberto(null)} />}
    </div>
  )
}

function ListaEventos({
  itens,
  vazio,
  extra,
  onAbrir,
}: {
  itens: Solicitacao[]
  vazio: string
  extra: (evento: Solicitacao) => string
  onAbrir: (evento: Solicitacao) => void
}) {
  if (!itens.length) return <p className="muted">{vazio}</p>
  return (
    <ul className="home-list">
      {itens.slice(0, 6).map((evento) => (
        <li key={evento.id}>
          <button className="linkish" type="button" onClick={() => onAbrir(evento)}>{evento.nomeEvento}</button>
          <span>{extra(evento)}</span>
        </li>
      ))}
    </ul>
  )
}
