import { useEffect, useMemo, useRef, useState } from 'react'
import { lerRascunho, salvarRascunho } from '../lib/intranetSession'
import { formatDateBR } from '../lib/dates'
import {
  calcularSaldoDia,
  eventosDoDia,
  eventosSobrepostos,
  formatDuracao,
  formatHorasPlanilha,
  formatMinutos,
  idEventoPai,
  intervaloAutomaticoMin,
  metricasDia2026,
  presencaMin,
  registroEfetivo,
  tipoFromCodigo,
  vincularEventoDia,
} from '../lib/jornada'
import { cargasContinuasDoProdutor } from '../lib/scheduleSuggestion'
import { horariosAposEntrada, jornadaPelosEventos } from '../lib/escalaHorario'
import { AVISO_BH_TOTVS, rotuloCodigoEscala } from '../lib/visibilidade'
import { atualizarSolicitacao, upsertEscala } from '../services/store'
import { useAppState } from '../hooks/useStore'
import { eventoNoCampus, type FiltroCampus } from '../lib/campusPreferencia'
import { textoAbonoFolgaObrigatoria } from '../lib/cltEscala'
import { calcularCoberturaDupla, janelaCoberturaDupla } from '../lib/coberturaDupla'
import { eventoExcedeJornada, orientacaoCoberturaIntervalo, precisaSugerirColega, sugerirSegundoColaborador } from '../lib/escalaCobertura'
import { CODIGO_ESCALA_LABEL, type CodigoEscala, type Pessoa, type TurnoEscala } from '../types'

const CODIGOS = Object.entries(CODIGO_ESCALA_LABEL) as [CodigoEscala, string][]

export function EscalaDiaModal({
  pessoa, data, gestor, verBh = false, campusFiltro = '', onClose,
}: {
  pessoa: Pessoa
  data: string
  gestor: boolean
  verBh?: boolean
  campusFiltro?: FiltroCampus
  onClose: () => void
}) {
  const state = useAppState()
  const atual = state.pessoas.find((p) => p.id === pessoa.id) ?? pessoa
  const registro = registroEfetivo(atual, data, state.escala)
  const [codigo, setCodigo] = useState<CodigoEscala>(registro.codigo ?? 'trabalho')
  const [turno, setTurno] = useState<TurnoEscala>(registro.turno ?? 'M/T')
  const [entrada1, setEntrada1] = useState(registro.entrada1 ?? registro.turnoInicio ?? '08:00')
  const [saida1, setSaida1] = useState(registro.saida1 ?? registro.turnoFim ?? '17:00')
  const [entrada2, setEntrada2] = useState(registro.entrada2 ?? '')
  const [saida2, setSaida2] = useState(registro.saida2 ?? '')
  const [intervaloManual, setIntervaloManual] = useState(Boolean(registro.intervaloManual))
  const [intervaloMin, setIntervaloMin] = useState(registro.intervaloMin ?? atual.horarioPadrao.intervaloMin)
  const [localNome, setLocalNome] = useState(registro.localNome ?? '')
  const [abrirLocal, setAbrirLocal] = useState(Boolean(registro.abrirLocal))
  const [horarioDiferenciado, setHorarioDiferenciado] = useState(Boolean(registro.horarioDiferenciado))
  const [freelancer, setFreelancer] = useState(Boolean(registro.freelancer))
  const [bhLiberadoMin, setBhLiberadoMin] = useState(registro.bhLiberadoMin ?? 0)
  const [alertaEventos, setAlertaEventos] = useState<string | null>(null)
  const [horaExtraEventos, setHoraExtraEventos] = useState(false)
  const [orientacaoIntervalo, setOrientacaoIntervalo] = useState<string | null>(null)
  const [copiadoAbono, setCopiadoAbono] = useState(false)
  const [resumoCobertura, setResumoCobertura] = useState<string | null>(null)
  const [avisoTerceiroApoio, setAvisoTerceiroApoio] = useState<string | null>(null)
  const pularSalvarRascunho = useRef(true)

  useEffect(() => {
    pularSalvarRascunho.current = true
    const salvo = lerRascunho('escala')?.dados as {
      pessoaId?: string
      data?: string
      codigo?: CodigoEscala
      turno?: TurnoEscala
      entrada1?: string
      saida1?: string
      entrada2?: string
      saida2?: string
      localNome?: string
    } | undefined
    if (!salvo || salvo.pessoaId !== atual.id || salvo.data !== data) return
    if (salvo.codigo) setCodigo(salvo.codigo)
    if (salvo.turno) setTurno(salvo.turno)
    if (salvo.entrada1) setEntrada1(salvo.entrada1)
    if (salvo.saida1) setSaida1(salvo.saida1)
    if (typeof salvo.entrada2 === 'string') setEntrada2(salvo.entrada2)
    if (typeof salvo.saida2 === 'string') setSaida2(salvo.saida2)
    if (typeof salvo.localNome === 'string') setLocalNome(salvo.localNome)
  }, [atual.id, data])

  useEffect(() => {
    if (pularSalvarRascunho.current) {
      pularSalvarRascunho.current = false
      return
    }
    salvarRascunho('escala', '/escala', {
      pessoaId: atual.id, data, codigo, turno, entrada1, saida1, entrada2, saida2, localNome,
    })
  }, [atual.id, data, codigo, turno, entrada1, saida1, entrada2, saida2, localNome])

  const eventos = eventosDoDia(data, state.solicitacoes.filter((evento) => eventoNoCampus(evento, campusFiltro)))
  const selecionados = eventos.filter((e) => {
    const pai = state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e
    return pai.equipeExecucaoIds.includes(atual.id)
  })
  const trabalha = codigo === 'trabalho'
  const previewEscala = useMemo(() => {
    const outros = state.escala.filter((d) => !(d.pessoaId === atual.id && d.data === data))
    return [...outros, {
      id: registro.id,
      pessoaId: atual.id,
      data,
      tipo: tipoFromCodigo(codigo),
      status: trabalha ? 'trabalho' as const : codigo === 'compensacao' ? 'compensacao' as const : codigo.startsWith('folga') ? 'folga' as const : 'ausencia' as const,
      codigo,
      turno,
      turnoInicio: entrada1,
      turnoFim: saida2 || saida1,
      entrada1,
      saida1,
      entrada2: entrada2 || undefined,
      saida2: saida2 || undefined,
      intervaloMin: intervaloManual ? intervaloMin : intervaloAutomaticoMin(atual.horarioPadrao.jornada, presencaMin(entrada1, saida2 || saida1), atual.horarioPadrao.intervaloMin),
      intervaloManual,
      localNome,
      abrirLocal,
      horarioDiferenciado,
      freelancer,
      bhLiberadoMin,
    }]
  }, [state.escala, atual, data, registro.id, codigo, turno, entrada1, saida1, entrada2, saida2, intervaloManual, intervaloMin, localNome, abrirLocal, horarioDiferenciado, freelancer, bhLiberadoMin, trabalha])
  const saldo = calcularSaldoDia(atual, data, previewEscala)
  const metricas = metricasDia2026(atual, data, previewEscala)
  const cargas = cargasContinuasDoProdutor(atual.id, data, state.solicitacoes)
  const sobrepoe = eventosSobrepostos(selecionados)
  const eventoLongo = eventoExcedeJornada(atual, selecionados)
  const jornadaExcede = precisaSugerirColega({
    hsDiariasMin: metricas.hsDiariasMin,
    cargaDiariaMin: atual.horarioPadrao.cargaDiariaMin,
    eventoLongo,
    horaExtra: horaExtraEventos,
    orientacaoIntervalo: Boolean(orientacaoIntervalo),
  })
  const segundo = jornadaExcede
    ? sugerirSegundoColaborador({ pessoa: atual, data, pessoas: state.pessoas, escala: state.escala, eventos: state.solicitacoes })
    : null
  const abono = textoAbonoFolgaObrigatoria(atual, data)
  const janelaDupla = selecionados.length
    ? janelaCoberturaDupla({ entrada1, saidaFinal: saida2 || saida1, eventos: selecionados })
    : null
  const previaDupla = segundo && janelaDupla
    ? calcularCoberturaDupla({
      primeiro: atual,
      segundo,
      janelaInicio: janelaDupla.inicio,
      janelaFim: janelaDupla.fim,
      eventos: selecionados,
    })
    : null

  function aplicarCoberturaDupla(colega: Pessoa, transferir: boolean) {
    if (!selecionados[0] || !janelaDupla) return
    const resultado = calcularCoberturaDupla({
      primeiro: atual,
      segundo: colega,
      janelaInicio: janelaDupla.inicio,
      janelaFim: janelaDupla.fim,
      eventos: selecionados,
    })
    const pai = state.solicitacoes.find((s) => s.id === idEventoPai(selecionados[0].id)) ?? selecionados[0]
    const equipe = transferir
      ? vincularEventoDia({ ...pai, equipeExecucaoIds: vincularEventoDia(pai, colega.id, true) }, atual.id, false)
      : vincularEventoDia(pai, colega.id, true)
    atualizarSolicitacao(pai.id, { equipeExecucaoIds: equipe })

    const gravarHorario = (pessoa: Pessoa, horario: typeof resultado.primeiro, manterEvento: boolean) => {
      const dia = registroEfetivo(pessoa, data, state.escala)
      upsertEscala({
        ...dia,
        id: dia.id || `${pessoa.id}-${data}`,
        pessoaId: pessoa.id,
        data,
        tipo: 'turno',
        status: 'trabalho',
        codigo: 'trabalho',
        turno: horario.entrada1 >= '12:00' ? 'T/N' : 'M/T',
        turnoInicio: horario.entrada1,
        turnoFim: horario.saida2,
        entrada1: horario.entrada1,
        saida1: horario.saida1,
        entrada2: horario.entrada2,
        saida2: horario.saida2,
        intervaloMin: horario.intervaloMin,
        intervaloManual: false,
        horarioDiferenciado: true,
        eventoIds: manterEvento ? Array.from(new Set([...(dia.eventoIds ?? []), pai.id])) : (dia.eventoIds ?? []).filter((id) => id !== pai.id),
        campus: pessoa.campus === 'POA' ? 'POA' : 'SL',
      })
    }

    if (!transferir) {
      gravarHorario(atual, resultado.primeiro, true)
      setCodigo('trabalho')
      setEntrada1(resultado.primeiro.entrada1)
      setSaida1(resultado.primeiro.saida1)
      setEntrada2(resultado.primeiro.entrada2)
      setSaida2(resultado.primeiro.saida2)
      setIntervaloManual(false)
      setIntervaloMin(resultado.primeiro.intervaloMin)
      setHorarioDiferenciado(true)
      setHoraExtraEventos(resultado.primeiro.extraMin > 0)
    }
    gravarHorario(colega, resultado.segundo, true)
    setResumoCobertura(resultado.resumo)
    setAvisoTerceiroApoio(resultado.aviso)
  }

  function persistir(next?: Partial<{
    codigo: CodigoEscala
    turno: TurnoEscala
    entrada1: string
    saida1: string
    entrada2: string
    saida2: string
    intervaloManual: boolean
    intervaloMin: number
    localNome: string
    abrirLocal: boolean
    horarioDiferenciado: boolean
    freelancer: boolean
    bhLiberadoMin: number
  }>) {
    const cod = next?.codigo ?? codigo
    const trab = cod === 'trabalho'
    const e1 = next?.entrada1 ?? entrada1
    const s1 = next?.saida1 ?? saida1
    const e2 = next?.entrada2 ?? entrada2
    const s2 = next?.saida2 ?? saida2
    const manual = next?.intervaloManual ?? intervaloManual
    const inter = next?.intervaloMin ?? intervaloMin
    upsertEscala({
      id: registro.id,
      pessoaId: atual.id,
      data,
      tipo: tipoFromCodigo(cod),
      status: trab ? 'trabalho' : cod === 'compensacao' ? 'compensacao' : cod.startsWith('folga') ? 'folga' : 'ausencia',
      codigo: cod,
      turno: next?.turno ?? turno,
      turnoInicio: trab ? e1 : undefined,
      turnoFim: trab ? (s2 || s1) : undefined,
      entrada1: trab ? e1 : undefined,
      saida1: trab ? s1 : undefined,
      entrada2: trab && e2 ? e2 : undefined,
      saida2: trab && s2 ? s2 : undefined,
      intervaloMin: trab ? (manual ? inter : intervaloAutomaticoMin(atual.horarioPadrao.jornada, presencaMin(e1, s2 || s1), atual.horarioPadrao.intervaloMin)) : 0,
      intervaloManual: manual,
      eventoIds: selecionados.map((e) => idEventoPai(e.id)),
      reservaIds: selecionados.map((e) => (state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e).reservaId).filter((x): x is string => Boolean(x)),
      localNome: next?.localNome ?? localNome,
      abrirLocal: next?.abrirLocal ?? abrirLocal,
      horarioDiferenciado: next?.horarioDiferenciado ?? horarioDiferenciado,
      freelancer: next?.freelancer ?? freelancer,
      bhLiberadoMin: next?.bhLiberadoMin ?? bhLiberadoMin,
      campus: atual.campus === 'POA' ? 'POA' : 'SL',
    })
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="modal" role="dialog" aria-label={`Escala de ${atual.apelido}`}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>Escala de {atual.apelido} — {formatDateBR(data)}</h2>
          <button className="btn ghost" type="button" onClick={onClose}>Fechar</button>
        </div>
        <p className="muted">Jornada padrão {atual.horarioPadrao.jornada} · intervalo {atual.horarioPadrao.intervaloMin} min · o sistema sugere, a decisão continua humana.</p>

        <div className="field">
          <label>Código</label>
          <select value={codigo} disabled={!gestor} onChange={(e) => { const v = e.target.value as CodigoEscala; setCodigo(v); persistir({ codigo: v }) }}>
            {CODIGOS.map(([id, label]) => <option key={id} value={id}>{rotuloCodigoEscala(id, verBh, label)}</option>)}
          </select>
        </div>

        {trabalha && (
          <>
            <div className="grid-3">
              <div className="field">
                <label>Turno</label>
                <select value={turno} disabled={!gestor} onChange={(e) => { const v = e.target.value as TurnoEscala; setTurno(v); persistir({ turno: v }) }}>
                  <option value="M/T">M/T</option>
                  <option value="T/N">T/N</option>
                </select>
              </div>
              <div className="field">
                <label>Entrada 1</label>
                <input className={abrirLocal ? 'abrir-local-campo' : horarioDiferenciado ? 'horario-diff' : ''} data-testid="entrada-1" type="time" value={entrada1} disabled={!gestor} onChange={(e) => {
                  const valor = e.target.value
                  const calc = horariosAposEntrada(atual, data, valor)
                  setEntrada1(calc.entrada1)
                  setSaida1(calc.saida1)
                  setEntrada2(calc.entrada2)
                  setSaida2(calc.saida2)
                  setIntervaloManual(false)
                  setIntervaloMin(calc.intervaloMin)
                  setHorarioDiferenciado(calc.horarioDiferenciado)
                  persistir({
                    entrada1: calc.entrada1,
                    saida1: calc.saida1,
                    entrada2: calc.entrada2,
                    saida2: calc.saida2,
                    intervaloManual: false,
                    intervaloMin: calc.intervaloMin,
                    horarioDiferenciado: calc.horarioDiferenciado,
                  })
                }} />
                {metricas.alertaDescanso && (
                  <span className="alerta-interjornada" data-testid="alerta-interjornada">
                    Interjornada menor que 11h{metricas.descansoMin != null ? ` · descanso ${formatHorasPlanilha(metricas.descansoMin)}` : ''}
                  </span>
                )}
              </div>
              <div className="field">
                <label>Saída 1</label>
                <input type="time" value={saida1} disabled={!gestor} onChange={(e) => { setSaida1(e.target.value); persistir({ saida1: e.target.value }) }} />
              </div>
              <div className="field">
                <label>Entrada 2</label>
                <input type="time" value={entrada2} disabled={!gestor} onChange={(e) => { setEntrada2(e.target.value); persistir({ entrada2: e.target.value }) }} />
              </div>
              <div className="field">
                <label>Saída 2</label>
                <input type="time" value={saida2} disabled={!gestor} onChange={(e) => { setSaida2(e.target.value); persistir({ saida2: e.target.value }) }} />
              </div>
              <div className="field">
                <label>Intervalo aplicado</label>
                <input
                  type="number"
                  value={intervaloManual ? intervaloMin : saldo.intervaloMin}
                  disabled={!gestor}
                  onChange={(e) => {
                    setIntervaloManual(true)
                    setIntervaloMin(Number(e.target.value))
                    persistir({ intervaloManual: true, intervaloMin: Number(e.target.value) })
                  }}
                />
                <span className="help">{intervaloManual ? 'Ajuste manual' : `Padrão do colaborador: ${atual.horarioPadrao.intervaloMin} min`}</span>
              </div>
            </div>
            <div className="field">
              <label>Local</label>
              <input value={localNome} disabled={!gestor} onChange={(e) => { setLocalNome(e.target.value); persistir({ localNome: e.target.value }) }} />
            </div>
            <div className="row">
              <label><input type="checkbox" checked={abrirLocal} disabled={!gestor} onChange={(e) => { setAbrirLocal(e.target.checked); persistir({ abrirLocal: e.target.checked }) }} /> Abrir o local do evento neste horário</label>
              <label><input type="checkbox" checked={horarioDiferenciado} disabled={!gestor} onChange={(e) => { setHorarioDiferenciado(e.target.checked); persistir({ horarioDiferenciado: e.target.checked }) }} /> Horário diferenciado entrada/saída</label>
              <label><input type="checkbox" checked={freelancer} disabled={!gestor} onChange={(e) => { setFreelancer(e.target.checked); persistir({ freelancer: e.target.checked }) }} /> Freelancer</label>
            </div>
            {verBh && (
              <div className="field">
                <label>BH Liberado (min)</label>
                <input type="number" value={bhLiberadoMin} disabled={!gestor} onChange={(e) => { setBhLiberadoMin(Number(e.target.value)); persistir({ bhLiberadoMin: Number(e.target.value) }) }} />
                {atual.bhLiberadoSabado && <button className="btn secondary" type="button" disabled={!gestor} onClick={() => { setBhLiberadoMin(60); persistir({ bhLiberadoMin: 60 }) }}>Atalho sábado 01:00</button>}
              </div>
            )}
          </>
        )}

        {codigo === 'folga_obrigatoria' && (
          <div className="card stack" data-testid="folga-obrigatoria-abono">
            <p>Folga obrigatória não abate o banco de horas. Impacto no banco: <strong data-testid="impacto-folga-obrigatoria">00h00</strong>.</p>
            <div className="row">
              <button className="btn" type="button" data-testid="email-abono-adriano" onClick={() => { void navigator.clipboard.writeText(`Assunto: ${abono.assunto}\n\n${abono.corpo}`); setCopiadoAbono(true) }}>E-mail de abono para Adriano</button>
              <button className="btn secondary" type="button" data-testid="copiar-abono" onClick={() => { void navigator.clipboard.writeText(`Assunto: ${abono.assunto}\n\n${abono.corpo}`); setCopiadoAbono(true) }}>Copiar texto</button>
              <a className="btn secondary" data-testid="mailto-abono" href={abono.mailto}>Abrir e-mail</a>
            </div>
            {copiadoAbono && <span className="muted">Texto copiado. O e-mail não é enviado automaticamente.</span>}
            <pre className="muted" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{abono.corpo}</pre>
          </div>
        )}

        {verBh && <p className="aviso-bh-faixa" data-testid="aviso-bh-totvs">{AVISO_BH_TOTVS}</p>}
        <div className="kpi-grid">
          <div className="kpi"><span className="muted">Hs diárias</span><strong data-testid="hs-diarias">{formatHorasPlanilha(metricas.hsDiariasMin)}</strong></div>
          {verBh && <div className="kpi"><span className="muted">Horas a mais</span><strong>{formatHorasPlanilha(metricas.horasAMaisMin)}</strong></div>}
          {verBh && <div className="kpi"><span className="muted">HE 100%</span><strong>{formatHorasPlanilha(metricas.he100Min)}</strong></div>}
          <div className="kpi"><span className="muted">Total Descanso</span><strong className={metricas.alertaDescanso ? 'entrada-abrir' : ''}>{metricas.descansoMin == null ? '—' : formatHorasPlanilha(metricas.descansoMin)}</strong></div>
          {verBh && <div className="kpi"><span className="muted">Impacto no banco</span><strong data-testid="impacto-banco">{formatMinutos(saldo.saldoMin)}</strong></div>}
          <div className="kpi"><span className="muted">Presença</span><strong>{formatDuracao(saldo.presencaMin)}</strong></div>
        </div>
        {alertaEventos && <div className="badge red" data-testid="alerta-descanso-eventos">{alertaEventos}</div>}
        {(horaExtraEventos || eventoLongo || jornadaExcede) && <div className="badge orange" data-testid="hora-extra-eventos">Hora extra: o evento é mais longo que a jornada do colaborador.</div>}
        {orientacaoIntervalo && <div className="notice" data-testid="orientacao-intervalo">{orientacaoIntervalo}</div>}
        {segundo && (
          <div className="suggest" data-testid="sugestao-segundo-colaborador">
            <strong>Sugestão: {segundo.apelido}</strong>
            <div className="motivo">Mesmo cargo e campus, livre neste dia, para cobrir o evento ou dividir a jornada.</div>
            {previaDupla && <div className="motivo" data-testid="previa-cobertura-dupla">{previaDupla.resumo}</div>}
            {previaDupla?.aviso && <div className="badge orange" data-testid="aviso-terceiro-apoio">{previaDupla.aviso}</div>}
            {gestor && selecionados[0] && (
              <div className="row">
                <button className="btn" type="button" data-testid="adicionar-segundo-colaborador" onClick={() => aplicarCoberturaDupla(segundo, false)}>Alocar {segundo.apelido} na cobertura</button>
                <button className="btn secondary" type="button" data-testid="transferir-segundo-colaborador" onClick={() => aplicarCoberturaDupla(segundo, true)}>Transferir cobertura para {segundo.apelido}</button>
              </div>
            )}
          </div>
        )}
        {resumoCobertura && <div className="notice" data-testid="resumo-cobertura-dupla">{resumoCobertura}</div>}
        {avisoTerceiroApoio && <div className="badge orange" data-testid="aviso-terceiro-apoio-aplicado">{avisoTerceiroApoio}</div>}

        {cargas.some((c) => c.nivel === 'alta') && (
          <div className="badge orange">Carga alta: cuidando de documentação de {cargas.find((c) => c.nivel === 'alta')?.eventoNome}</div>
        )}
        {sobrepoe && <div className="badge orange">Há sobreposição de horário entre os eventos marcados.</div>}

        <div className="row">
          <strong>Eventos do dia</strong>
          {gestor && (
            <button className="btn secondary" type="button" data-testid="ajustar-pelos-eventos" onClick={() => {
              const jornada = jornadaPelosEventos(atual, data, selecionados, state.escala, { entrada1 })
              if (!jornada) return
              setCodigo('trabalho')
              setEntrada1(jornada.entrada1)
              setSaida1(jornada.saida1)
              setEntrada2(jornada.entrada2)
              setSaida2(jornada.saida2)
              setIntervaloManual(false)
              setIntervaloMin(jornada.intervaloMin)
              setHorarioDiferenciado(jornada.horarioDiferenciado)
              setAlertaEventos(jornada.alertaDescanso)
              setHoraExtraEventos(jornada.horaExtra || jornada.eventoExcedeCarga)
              setOrientacaoIntervalo(jornada.intervaloDuranteEvento
                ? orientacaoCoberturaIntervalo(atual, segundo, jornada.saida1, jornada.entrada2)
                : jornada.orientacaoIntervalo)
              persistir({
                codigo: 'trabalho',
                entrada1: jornada.entrada1,
                saida1: jornada.saida1,
                entrada2: jornada.entrada2,
                saida2: jornada.saida2,
                intervaloManual: false,
                intervaloMin: jornada.intervaloMin,
                horarioDiferenciado: jornada.horarioDiferenciado,
              })
            }}>Ajustar entrada/saída pelo(s) evento(s)</button>
          )}
        </div>

        <div className="stack">
          {eventos.map((e) => {
            const pai = state.solicitacoes.find((s) => s.id === idEventoPai(e.id)) ?? e
            const marcado = pai.equipeExecucaoIds.includes(atual.id)
            const nomes = pai.equipeExecucaoIds.map((id) => state.pessoas.find((p) => p.id === id)?.apelido).filter(Boolean).join(', ')
            return (
              <button
                key={e.id}
                type="button"
                className={`evento-pick ${marcado ? 'on' : ''}`}
                disabled={!gestor}
                onClick={() => {
                  atualizarSolicitacao(pai.id, { equipeExecucaoIds: vincularEventoDia(pai, atual.id, !marcado) })
                }}
              >
                <strong>{e.horaInicio}–{e.horaFim} · {e.nomeEvento}</strong>
                <span>{e.localNome} · {pai.reservaId ? `ID ${pai.reservaId} · ` : ''}{pai.tipo} · {nomes || 'ninguém escalado'}</span>
              </button>
            )
          })}
          {!eventos.length && <p className="muted">Nenhum evento neste dia.</p>}
        </div>
      </div>
    </>
  )
}
