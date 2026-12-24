import { aplicarDiasUteis, aplicarJornada, DIAS_SEMANA } from '../lib/jornada'
import { AVISO_BH_TOTVS, podeVerBh } from '../lib/visibilidade'
import { atualizarPessoa } from '../services/store'
import { useSessao } from '../hooks/useStore'
import type { DiaAula, DiaSemana, JornadaPadrao, Pessoa, TurnoAula } from '../types'

const TURNOS: { id: TurnoAula; label: string }[] = [
  { id: 'manha', label: 'Manhã' },
  { id: 'tarde', label: 'Tarde' },
  { id: 'noite', label: 'Noite' },
]

export function HorarioPadraoEditor({ pessoa, onClose }: { pessoa: Pessoa; onClose?: () => void }) {
  const h = pessoa.horarioPadrao
  const aulas = pessoa.diasAula ?? []
  const verBh = podeVerBh(useSessao())

  function salvar(patch: Partial<Pessoa['horarioPadrao']>) {
    atualizarPessoa(pessoa.id, { horarioPadrao: { ...h, ...patch } })
  }

  function toggleAula(dia: DiaSemana, turno: TurnoAula) {
    const existe = aulas.some((a) => a.dia === dia && a.turno === turno)
    const diasAula: DiaAula[] = existe ? aulas.filter((a) => !(a.dia === dia && a.turno === turno)) : [...aulas, { dia, turno }]
    atualizarPessoa(pessoa.id, { diasAula })
  }

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3>Horário padrão · {pessoa.apelido}</h3>
        {onClose && <button className="btn ghost" type="button" onClick={onClose}>Fechar</button>}
      </div>
      <div className="grid-3">
        <div className="field">
          <label>Jornada padrão</label>
          <select value={h.jornada} onChange={(e) => atualizarPessoa(pessoa.id, { horarioPadrao: aplicarJornada(h, e.target.value as JornadaPadrao) })}>
            <option value="8h">8h</option>
            <option value="6h">6h</option>
          </select>
        </div>
        <div className="field">
          <label>Intervalo padrão (min)</label>
          <input type="number" value={h.intervaloMin} onChange={(e) => salvar({ intervaloMin: Number(e.target.value) })} />
          <span className="help">Padrão 60 min na jornada 8h e 15 min na 6h. Editável por colaborador.</span>
        </div>
        <div className="field">
          <label>Carga diária esperada (min)</label>
          <input type="number" value={h.cargaDiariaMin} onChange={(e) => salvar({ cargaDiariaMin: Number(e.target.value) })} />
        </div>
        {verBh && (
          <div className="field">
            <label>Banco de horas inicial (min)</label>
            <input type="number" value={h.bancoHorasInicialMin} onChange={(e) => salvar({ bancoHorasInicialMin: Number(e.target.value) })} />
            <span className="badge">{AVISO_BH_TOTVS}</span>
          </div>
        )}
      </div>
      {verBh && <label><input type="checkbox" checked={Boolean(pessoa.bhLiberadoSabado)} onChange={(e) => atualizarPessoa(pessoa.id, { bhLiberadoSabado: e.target.checked })} /> BH Liberado padrão 01:00 aos sábados</label>}
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => {
          const ref = h.dias[1]
          atualizarPessoa(pessoa.id, { horarioPadrao: aplicarDiasUteis(h, ref.entrada, ref.saida) })
        }}>Aplicar para dias úteis</button>
        <span className="muted">Ajuste fino por dia abaixo. Folga padrão = dia sem trabalho.</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Dia</th><th>Trabalha</th><th>Entrada</th><th>Saída</th></tr></thead>
          <tbody>
            {DIAS_SEMANA.map((d) => {
              const dia = h.dias[d.id]
              return (
                <tr key={d.id}>
                  <td>{d.label}</td>
                  <td>
                    <input type="checkbox" checked={dia.trabalha} onChange={(e) => {
                      const dias = { ...h.dias, [d.id]: { ...dia, trabalha: e.target.checked } }
                      salvar({ dias })
                    }} />
                  </td>
                  <td><input type="time" value={dia.entrada} onChange={(e) => salvar({ dias: { ...h.dias, [d.id]: { ...dia, entrada: e.target.value } } })} /></td>
                  <td><input type="time" value={dia.saida} onChange={(e) => salvar({ dias: { ...h.dias, [d.id]: { ...dia, saida: e.target.value } } })} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div>
        <strong>Dias de aula / noites livres</strong>
        <p className="muted">A sugestão da escala alerta se tentar escalar neste turno.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Dia</th>{TURNOS.map((t) => <th key={t.id}>{t.label}</th>)}</tr></thead>
            <tbody>
              {DIAS_SEMANA.map((d) => (
                <tr key={d.id}>
                  <td>{d.label}</td>
                  {TURNOS.map((t) => (
                    <td key={t.id}>
                      <input type="checkbox" checked={aulas.some((a) => a.dia === d.id && a.turno === t.id)} onChange={() => toggleAula(d.id, t.id)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
