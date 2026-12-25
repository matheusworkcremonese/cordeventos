import { useEffect, useMemo, useState } from 'react'
import { EscalaDiaModal } from '../components/EscalaDiaModal'
import { HorarioPadraoEditor } from '../components/HorarioPadraoEditor'
import { addDays, formatDateBR, startOfWeekMonday, weekdayShort } from '../lib/dates'
import {
  avaliar5x2,
  bancoAcumuladoMin,
  bancoSemanaMin,
  eventosDoDia,
  formatHorasPlanilha,
  formatMinutos,
  idEventoPai,
  metricasDia2026,
  registroEfetivo,
  statusDoDia,
} from '../lib/jornada'
import { podeGerirEscala } from '../lib/permissions'
import { resumoCargaPessoa, sugerirEquipeExecucao } from '../lib/scheduleSuggestion'
import { dataHojeLocal, filtrarMinhaEscala, folgasPadraoSemana, preencherSemanaColaborador } from '../lib/escalaHorario'
import { eventoNoCampus, pessoaNoCampus } from '../lib/campusPreferencia'
import { alertaSeisDiasSeguidos, resumoDomingosMes } from '../lib/cltEscala'
import { SeletorCampus } from '../components/SeletorCampus'
import { AlertasResumo } from '../components/AlertasResumo'
import { DetailDrawer } from '../components/DetailDrawer'
import { useCampusPreferido } from '../hooks/useCampusPreferido'
import { AVISO_BH_TOTVS, podeVerBh, rotuloCodigoEscala } from '../lib/visibilidade'
import { atualizarSolicitacao, upsertEscala } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import { CODIGO_ESCALA_LABEL, type Pessoa, type Solicitacao } from '../types'

type VistaEscala = 'semanal' | 'dia'

export function EscalaPage() {
  const state = useAppState()
  const sessao = useSessao()
  const [cursor, setCursor] = useState('2027-08-18')
  const [vista, setVista] = useState<VistaEscala>('semanal')
  const [campus, setCampus] = useCampusPreferido()
  const [campusDia, setCampusDia] = useState<'SL' | 'POA'>(sessao.campus === 'POA' ? 'POA' : 'SL')
  const [eventoId, setEventoId] = useState('sol-12')
  const [celula, setCelula] = useState<{ pessoa: Pessoa; data: string } | null>(null)
  const [editando, setEditando] = useState<Pessoa | null>(null)
  const [semanaPessoa, setSemanaPessoa] = useState<Pessoa | null>(null)
  const [somenteMinha, setSomenteMinha] = useState(false)
  const [semanaInteira, setSemanaInteira] = useState(false)
  const [aberto, setAberto] = useState<Solicitacao | null>(null)
  useEffect(() => {
    if (campus === 'SL' || campus === 'POA') setCampusDia(campus)
  }, [campus])
  const verBh = podeVerBh(sessao)
  const semana = startOfWeekMonday(cursor)
  const dias = Array.from({ length: 7 }, (_, i) => addDays(semana, i))
  const equipe = filtrarMinhaEscala(
    state.pessoas.filter((p) => ['produtor', 'tecnico', 'responsavel_escala', 'coordenador'].includes(p.papel))
      .filter((p) => pessoaNoCampus(p, campus)),
    sessao.id,
    somenteMinha,
  )
  const equipeDia = filtrarMinhaEscala(
    state.pessoas.filter((p) => ['produtor', 'tecnico', 'responsavel_escala', 'coordenador'].includes(p.papel))
      .filter((p) => p.campus === campusDia || p.campus === 'Ambos'),
    sessao.id,
    somenteMinha,
  )
  const eventosCampus = state.solicitacoes.filter((s) => eventoNoCampus(s, campus))
  const evento = eventosCampus.find((s) => s.id === eventoId) ?? eventosCampus.find((s) => s.data === cursor) ?? eventosCampus[0]
  const sugestoes = useMemo(() => {
    if (!evento) return []
    return sugerirEquipeExecucao({ evento, pessoas: state.pessoas, eventos: state.solicitacoes, escala: state.escala })
  }, [evento, state])
  const gestor = podeGerirEscala(sessao)
  const sugestoesVisiveis = useMemo(() => {
    const top = sugestoes.filter((s) => s.disponivel).slice(0, 5)
    const destaques = sugestoes.filter((s) => !s.disponivel || s.cargasContinuas.some((c) => c.nivel === 'alta') || s.motivos.some((m) => m.includes('Aula')))
    const ids = new Set<string>()
    return [...top, ...destaques].filter((s) => {
      if (ids.has(s.pessoa.id)) return false
      ids.add(s.pessoa.id)
      return true
    })
  }, [sugestoes])
  const eventosSemana = dias.flatMap((d) => eventosDoDia(d, eventosCampus).map((e) => ({ ...e, dia: d })))
  const semCobertura = eventosSemana.filter((e) => {
    const pai = state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e
    return pai.equipeExecucaoIds.length === 0 && (pai.status === 'confirmado' || pai.status === 'produtor_definido')
  })
  const proximaSemana = addDays(semana, 7)
  const diasProxima = Array.from({ length: 7 }, (_, i) => addDays(proximaSemana, i))
  const semResponsavelProxima = diasProxima.flatMap((d) => eventosDoDia(d, state.solicitacoes))
    .filter((e) => {
      const pai = state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e
      return pai.equipeExecucaoIds.length === 0 && ['confirmado', 'produtor_definido', 'aguardando_produtor'].includes(pai.status)
    })
  const bancoBloqueado = state.diasBloqueadosBanco?.includes(cursor)

  const cardsDoDia = (
    <div className="escala-mobile" data-testid="escala-mobile-cards">
      <div className="dias-semana-mobile" data-testid="seletor-dias-escala">
        {dias.map((d) => (
          <button key={d} type="button" className={d === cursor ? 'on' : ''} onClick={() => setCursor(d)}>
            {weekdayShort(d)}
          </button>
        ))}
      </div>
      <button className="btn secondary" type="button" data-testid="ver-semana-inteira" onClick={() => setSemanaInteira((v) => !v)}>
        {semanaInteira ? 'Ver cards do dia' : 'Ver semana inteira'}
      </button>
      {!semanaInteira && equipe.map((p) => {
        const regra = avaliar5x2(p, state.escala, dias)
        const banco = bancoAcumuladoMin(p, state.escala)
        const reg = registroEfetivo(p, cursor, state.escala)
        const status = statusDoDia(state.escala.find((x) => x.pessoaId === p.id && x.data === cursor), p, cursor)
        return (
          <button className="card cell-btn escala-card-dia" key={p.id} type="button" data-testid={`escala-card-${p.apelido}`} onClick={() => setCelula({ pessoa: p, data: cursor })}>
            <strong>{p.apelido}</strong>
            <div className="muted">{formatDateBR(cursor)} · {reg.codigo ? rotuloCodigoEscala(reg.codigo, verBh, CODIGO_ESCALA_LABEL[reg.codigo]) : rotuloStatus(status, verBh)}</div>
            {status === 'trabalho' && <div>{(reg.entrada1 ?? reg.turnoInicio ?? '—')}–{(reg.saida2 || reg.saida1 || '—')}</div>}
            <div className="row">
              <span className={`badge ${regra.ok ? 'green' : 'orange'}`}>{regra.label}</span>
              {verBh && <span className="badge">{formatMinutos(banco)}</span>}
            </div>
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="stack">
      {cardsDoDia}
      <div className="row">
        <button className={`btn ${vista === 'semanal' ? '' : 'secondary'}`} type="button" onClick={() => setVista('semanal')}>Semanal</button>
        <button className={`btn ${vista === 'dia' ? '' : 'secondary'}`} type="button" data-testid="vista-dia-campus" onClick={() => setVista('dia')}>Dia × Campus</button>
        <input type="date" value={cursor} onChange={(e) => setCursor(e.target.value)} />
        <button className="btn secondary" type="button" data-testid="escala-hoje" onClick={() => setCursor(dataHojeLocal())}>Hoje</button>
        <button className="btn secondary" type="button" data-testid="escala-semana-demo" onClick={() => setCursor('2027-08-18')}>Semana demo</button>
        <button className={`btn ${somenteMinha ? '' : 'secondary'}`} type="button" data-testid="minha-escala" onClick={() => setSomenteMinha((v) => !v)}>Minha escala</button>
        <span className="muted">Semana de {formatDateBR(semana)}</span>
        <SeletorCampus valor={campus} onChange={setCampus} />
        <button className="btn secondary" type="button" data-testid="proxima-semana" onClick={() => setCursor(proximaSemana)}>
          Próxima semana (escala da semana anterior) · {semResponsavelProxima.length} sem responsável
        </button>
      </div>
      <AlertasResumo
        eventos={eventosCampus}
        bufferMontagemMin={state.bufferMontagemMin}
        bufferDesmontagemMin={state.bufferDesmontagemMin}
        pessoas={state.pessoas}
        escala={state.escala}
        onAbrir={setAberto}
        campusFiltro={campus}
      />
      <p className="muted">Clique na célula para abrir o dia. O 5x2 alerta; a decisão continua com quem monta a escala.{verBh ? ` Fechamento do banco: ${formatDateBR(state.dataFechamentoBanco)}${bancoBloqueado ? ' · dia bloqueado para tirar banco' : ''}.` : ''}</p>
      {verBh && <span className="badge" data-testid="aviso-bh-totvs">{AVISO_BH_TOTVS}</span>}

      {vista === 'semanal' && (
        <>
          <div className={semanaInteira ? 'escala-semana-scroll' : undefined}>
          <div className={`week-grid escala-grid grade-calendario ${semanaInteira ? 'semana-aberta' : ''}`} data-testid="escala-grade">
            <div className="week-head cabecalho-datas">Pessoa</div>
            {dias.map((d) => <div key={d} className="week-head cabecalho-datas">{weekdayShort(d)} {d.slice(8)}</div>)}
            {equipe.map((p) => {
              const regra = avaliar5x2(p, state.escala, dias)
              const banco = bancoAcumuladoMin(p, state.escala)
              const semanaBanco = bancoSemanaMin(p, state.escala, dias)
              const seisDias = alertaSeisDiasSeguidos(p, dias, state.escala)
              const domingos = resumoDomingosMes(p, cursor, state.escala)
              return (
                <div key={p.id} style={{ display: 'contents' }}>
                  <div className="week-name">
                    <button className="linkish" type="button" onClick={() => setEditando(p)}>{p.apelido}</button>
                    <span className={`badge ${regra.ok ? 'green' : 'orange'}`} data-testid={`cincoxd-${p.apelido}`} title={regra.alertas.join(' · ') || '5x2 ok'}>{regra.label}</span>
                    {seisDias && <span className="badge orange" data-testid={`seis-dias-${p.apelido}`}>6 dias seguidos</span>}
                    {domingos.abaixo && <span className="badge orange" data-testid={`domingos-${p.apelido}`}>Domingos {domingos.folgas}/{domingos.minimo}</span>}
                    {verBh && (
                      <span className={`badge ${banco > 180 ? 'orange' : banco < 0 ? 'gray' : 'green'}`} title={`Semana ${formatMinutos(semanaBanco)} · acumulado ${formatMinutos(banco)}`} data-testid={`banco-${p.apelido}`}>
                        {formatMinutos(banco)}
                      </span>
                    )}
                    {gestor && <button className="btn secondary" type="button" data-testid={`preencher-semana-${p.apelido}`} onClick={() => setSemanaPessoa(p)}>Preencher semana</button>}
                  </div>
                  {dias.map((d) => {
                    const reg = registroEfetivo(p, d, state.escala)
                    const status = statusDoDia(state.escala.find((x) => x.pessoaId === p.id && x.data === d), p, d)
                    const metricas = metricasDia2026(p, d, state.escala)
                    const carga = resumoCargaPessoa(p.id, d, state.solicitacoes, state.escala)
                    const ferias = reg.codigo === 'ferias'
                    return (
                      <button
                        key={d}
                        type="button"
                        className={`week-cell cell-btn ${status !== 'trabalho' ? 'off' : ''} ${ferias ? 'ferias' : ''} ${metricas.alertaDescanso ? 'descanso-alerta' : ''}`}
                        title={verBh ? `${carga} · Horas a mais ${formatHorasPlanilha(metricas.horasAMaisMin)}` : carga}
                        onClick={() => setCelula({ pessoa: p, data: d })}
                      >
                        <strong>{reg.codigo ? rotuloCodigoEscala(reg.codigo, verBh, CODIGO_ESCALA_LABEL[reg.codigo]) : rotuloStatus(status, verBh)}</strong>
                        {status === 'trabalho' && (
                          <span className={`${reg.abrirLocal ? 'abrir-local' : 'muted'} ${reg.horarioDiferenciado ? 'horario-diff' : ''} blocos-horario`} data-testid="blocos-horario">
                            <span>{(reg.entrada1 ?? reg.turnoInicio ?? '—')}–{(reg.saida1 ?? '—')}</span>
                            {reg.entrada2 && reg.saida2 ? <span>{reg.entrada2}–{reg.saida2}</span> : null}
                          </span>
                        )}
                        {reg.freelancer && <span className="badge roxo">Freelancer</span>}
                        {verBh && <span className={carga.includes('Carga alta') ? 'carga-chip alta' : 'carga-chip'}>{formatHorasPlanilha(metricas.horasAMaisMin)}</span>}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
          </div>

        </>
      )}

      {vista === 'dia' && (
        <div className="stack" data-testid="escala-dia-campus">
          <div className="row">
            <button className={`btn ${campusDia === 'SL' ? '' : 'secondary'}`} type="button" onClick={() => setCampusDia('SL')}>SL</button>
            <button className={`btn ${campusDia === 'POA' ? '' : 'secondary'}`} type="button" onClick={() => setCampusDia('POA')}>POA</button>
            <span className="muted">{formatDateBR(cursor)} · {campusDia}</span>
          </div>
          <div className="table-wrap">
            <table className="escala-dia-table">
              <thead>
                <tr>
                  <th>Pessoa</th><th>Turno</th><th>Entrada 1</th><th>Saída 1</th><th>Entrada 2</th><th>Saída 2</th>
                  <th>Local</th><th>Nº Reserva / Evento(s)</th><th>Hs diárias</th><th>Total Descanso</th>{verBh && <><th>Horas a mais</th><th>BH Liberado</th><th>HE 100%</th></>}
                </tr>
              </thead>
              <tbody>
                {equipeDia.map((p) => {
                  const m = metricasDia2026(p, cursor, state.escala)
                  const reg = m.registro
                  const eventos = (reg.eventoIds ?? []).map((id) => state.solicitacoes.find((s) => s.id === idEventoPai(id))).filter(Boolean)
                  const reservas = [...(reg.reservaIds ?? []), ...eventos.map((e) => e?.reservaId).filter(Boolean)]
                  return (
                    <tr key={p.id} className={`clickable ${reg.codigo === 'ferias' ? 'ferias' : ''} ${m.alertaDescanso ? 'descanso-alerta' : ''}`} onClick={() => setCelula({ pessoa: p, data: cursor })}>
                      <td>
                        {p.apelido}
                        {reg.freelancer && <span className="badge roxo">Freelancer</span>}
                      </td>
                      <td>{reg.status === 'trabalho' ? (reg.turno ?? '—') : (reg.codigo ? rotuloCodigoEscala(reg.codigo, verBh, CODIGO_ESCALA_LABEL[reg.codigo]) : '—')}</td>
                      <td className={`${reg.status === 'trabalho' && reg.abrirLocal ? 'abrir-local' : ''} ${reg.status === 'trabalho' && reg.horarioDiferenciado ? 'horario-diff' : ''}`}>{reg.status === 'trabalho' ? (reg.entrada1 ?? '—') : '—'}</td>
                      <td>{reg.status === 'trabalho' ? (reg.saida1 ?? '—') : '—'}</td>
                      <td>{reg.status === 'trabalho' ? (reg.entrada2 ?? '—') : '—'}</td>
                      <td>{reg.status === 'trabalho' ? (reg.saida2 ?? '—') : '—'}</td>
                      <td>{reg.status === 'trabalho' ? (reg.localNome ?? '—') : '—'}</td>
                      <td>
                        {reservas.length ? reservas.join(' · ') : '—'}
                        {eventos.length > 1 && <div className="eventos-sep">{eventos.map((e) => e!.nomeEvento).join(' | ')}</div>}
                        {eventos.length === 1 && <div className="muted">{eventos[0]!.nomeEvento}</div>}
                      </td>
                      <td>{formatHorasPlanilha(m.hsDiariasMin)}</td>
                      <td className={m.alertaDescanso ? 'entrada-abrir' : ''}>{m.descansoMin == null ? '—' : formatHorasPlanilha(m.descansoMin)}{m.alertaDescanso ? ' · < 11h' : ''}</td>
                      {verBh && <td>{formatHorasPlanilha(m.horasAMaisMin)}</td>}
                      {verBh && <td>{formatHorasPlanilha(m.bhLiberadoMin)}</td>}
                      {verBh && <td>{formatHorasPlanilha(m.he100Min)}</td>}
                    </tr>
                  )
                })}
                <tr className="vaga-reservada"><td>Reservado Técnico</td><td colSpan={verBh ? 12 : 9} className="muted">Slot de vaga · {campusDia}</td></tr>
                <tr className="vaga-reservada"><td>Reservado Produtor(a)</td><td colSpan={verBh ? 12 : 9} className="muted">Slot de vaga · {campusDia}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card stack">
        <h2>Eventos do dia</h2>
        <p className="muted">{semCobertura.length} evento(s) da semana ainda sem responsável no dia.</p>
        {eventosSemana.filter((e) => e.data === cursor || (state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e).equipeExecucaoIds.length === 0).map((e) => {
          const pai = state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e
          return (
          <div className="suggest" key={e.id}>
            <strong>{formatDateBR(e.data)} · {e.horaInicio} · {e.nomeEvento}</strong>
            <div className="motivo">{e.localNome} · {pai.equipeExecucaoIds.length ? `${pai.equipeExecucaoIds.length} escalado(s)` : 'Sem responsável no dia'}</div>
            {gestor && pai.equipeExecucaoIds.length === 0 && (() => {
              const sug = sugerirEquipeExecucao({ evento: pai, pessoas: state.pessoas, eventos: state.solicitacoes, escala: state.escala }).find((s) => s.disponivel)
              if (!sug) return null
              const campusSug = sug.pessoa.campus === 'Ambos' ? 'SL/POA' : sug.pessoa.campus
              return (
                <div className="row" style={{ marginTop: 8 }}>
                  <span data-testid="sugestao-nome">Sugestão: {sug.pessoa.apelido} ({campusSug} · livre)</span>
                  <button className="btn secondary" type="button" data-testid={`adicionar-${sug.pessoa.apelido}`} onClick={() => {
                    atualizarSolicitacao(pai.id, { equipeExecucaoIds: [sug.pessoa.id] })
                  }}>+ Adicionar {sug.pessoa.apelido}</button>
                </div>
              )
            })()}
          </div>
          )
        })}
      </div>

      <div className="card stack">
        <h2>Quem toca o evento no dia</h2>
        <select value={evento?.id ?? ''} onChange={(e) => setEventoId(e.target.value)}>
          {state.solicitacoes.filter((s) => (s.status === 'confirmado' || s.status === 'produtor_definido') && eventoNoCampus(s, campus)).map((s) => (
            <option key={s.id} value={s.id}>{formatDateBR(s.data)} · {s.nomeEvento}</option>
          ))}
        </select>
        {evento && <SugestaoBox evento={evento} sugestoes={sugestoesVisiveis} gestor={gestor} verBh={verBh} sessaoNome={sessao.nome} sessaoId={sessao.id} />}
      </div>

      {aberto && <DetailDrawer item={aberto} onClose={() => setAberto(null)} />}
      {celula && <EscalaDiaModal pessoa={celula.pessoa} data={celula.data} gestor={gestor} verBh={verBh} campusFiltro={campus} onClose={() => setCelula(null)} />}
      {semanaPessoa && (
        <PreencherSemanaModal
          pessoa={semanaPessoa}
          dias={dias}
          onClose={() => setSemanaPessoa(null)}
          onAplicar={(folgas) => {
            for (const dia of preencherSemanaColaborador(semanaPessoa, dias, folgas)) upsertEscala(dia)
            setSemanaPessoa(null)
          }}
        />
      )}
      {editando && (
        <>
          <div className="drawer-backdrop" onClick={() => setEditando(null)} />
          <div className="modal">
            <HorarioPadraoEditor pessoa={state.pessoas.find((p) => p.id === editando.id) ?? editando} onClose={() => setEditando(null)} />
          </div>
        </>
      )}
    </div>
  )
}

function PreencherSemanaModal({
  pessoa, dias, onClose, onAplicar,
}: {
  pessoa: Pessoa
  dias: string[]
  onClose: () => void
  onAplicar: (folgas: string[]) => void
}) {
  const [folgas, setFolgas] = useState<string[]>(() => folgasPadraoSemana(pessoa, dias))
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="modal stack" data-testid="modal-preencher-semana">
        <h2>Preencher semana · {pessoa.apelido}</h2>
        <p className="muted">Aplica o turno padrão de segunda a domingo, com 2 folgas no esquema 5x2.</p>
        <div className="row">
          {dias.map((data) => (
            <label key={data}>
              <input
                type="checkbox"
                checked={folgas.includes(data)}
                onChange={(e) => setFolgas((atual) => e.target.checked ? [...atual, data] : atual.filter((d) => d !== data))}
              /> {data.slice(8)}
            </label>
          ))}
        </div>
        <div className="row">
          <button className="btn" type="button" onClick={() => onAplicar(folgas)}>Aplicar semana</button>
          <button className="btn secondary" type="button" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </>
  )
}

function rotuloStatus(status: string, verBh: boolean) {
  if (status === 'trabalho') return 'Trabalho'
  if (status === 'folga') return 'Folga'
  if (status === 'compensacao') return verBh ? 'Banco' : 'Compensação'
  return 'Ausência'
}

function SugestaoBox({
  evento, sugestoes, gestor, verBh, sessaoNome, sessaoId,
}: {
  evento: Solicitacao
  sugestoes: ReturnType<typeof sugerirEquipeExecucao>
  gestor: boolean
  verBh: boolean
  sessaoNome: string
  sessaoId: string
}) {
  return (
    <div className="stack">
      <p>Produtor responsável: <strong>{evento.produtorResponsavelId ? 'definido' : 'ainda não'}</strong>. Execução atual: {evento.equipeExecucaoIds.length || 0} pessoa(s).</p>
      <p className="muted">Sugestão inteligente e explicável — nada é atribuído sem confirmação humana.</p>
      {sugestoes.slice(0, 8).map((s) => (
        <div className="suggest" key={s.pessoa.id} data-testid={`sugestao-${s.pessoa.apelido}`}>
          <strong>{s.pessoa.apelido} · {s.disponivel ? 'disponível' : 'indisponível'} · nota {s.pontuacao}</strong>
          {s.motivos.filter((m) => verBh || !m.toLowerCase().includes('banco')).map((m) => <div className="motivo" key={m}>{m}</div>)}
          {gestor && (
            <div className="row" style={{ marginTop: 8 }}>
              <span>Sugestão: {s.pessoa.apelido} ({s.pessoa.campus === 'Ambos' ? 'SL/POA' : s.pessoa.campus} · {s.disponivel ? 'livre' : 'ocupado'})</span>
              <button className="btn secondary" type="button" onClick={() => {
                const ids = Array.from(new Set([...evento.equipeExecucaoIds, s.pessoa.id]))
                atualizarSolicitacao(evento.id, { equipeExecucaoIds: ids }, {
                  id: crypto.randomUUID(),
                  quando: new Date().toISOString(),
                  quemId: sessaoId,
                  quemNome: sessaoNome,
                  acao: 'Escala',
                  detalhe: `${s.pessoa.apelido} confirmado para tocar o evento`,
                })
              }}>+ Adicionar {s.pessoa.apelido}</button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
