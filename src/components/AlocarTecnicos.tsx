import { useMemo, useState } from 'react'
import { alocarTecnicoNoEvento, removerTecnicoDoEvento } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import type { Pessoa, Solicitacao } from '../types'

function campusCompativel(pessoa: Pessoa, evento: Solicitacao): boolean {
  return pessoa.campus === evento.campus || pessoa.campus === 'Ambos' || evento.campus === 'Online' || evento.campus === 'Fora da sede'
}

export function tecnicosAlocados(evento: Solicitacao, pessoas: Pessoa[]): Pessoa[] {
  const ids = new Set(evento.equipeExecucaoIds)
  if (evento.tecnicoResponsavelId) ids.add(evento.tecnicoResponsavelId)
  return pessoas.filter((pessoa) => pessoa.papel === 'tecnico' && ids.has(pessoa.id))
}

export function AlocarTecnicos({ evento }: { evento: Solicitacao }) {
  const state = useAppState()
  const sessao = useSessao()
  const [escolhido, setEscolhido] = useState('')
  const tecnicos = useMemo(
    () => state.pessoas.filter((pessoa) => pessoa.papel === 'tecnico' && pessoa.ativo !== false && pessoa.statusAcesso !== 'desligado'),
    [state.pessoas],
  )
  const alocados = tecnicosAlocados(evento, state.pessoas)
  const alocadosIds = new Set(alocados.map((pessoa) => pessoa.id))
  const disponiveis = tecnicos.filter((pessoa) => !alocadosIds.has(pessoa.id))
  const doCampus = disponiveis.filter((pessoa) => campusCompativel(pessoa, evento))
  const outros = disponiveis.filter((pessoa) => !campusCompativel(pessoa, evento))

  function adicionar(id: string) {
    if (!id) return
    alocarTecnicoNoEvento(evento.id, id, sessao)
    setEscolhido('')
  }

  return (
    <div className="card stack alocar-tecnicos" data-testid="alocar-tecnicos">
      <strong>Técnico(s) alocado(s)</strong>
      <p className="muted">Inclua ou remova com um clique. A alocação fica no evento e na operação do dia / Escala.</p>
      <div className="chips" data-testid="tecnicos-alocados">
        {alocados.map((pessoa) => (
          <span key={pessoa.id} className="chip on" data-testid={`tecnico-chip-${pessoa.id}`}>
            {pessoa.apelido} · {pessoa.campus}
            <button className="btn ghost" type="button" data-testid={`remover-tecnico-${pessoa.id}`} onClick={() => removerTecnicoDoEvento(evento.id, pessoa.id, sessao)}>Remover</button>
          </span>
        ))}
        {!alocados.length && <span className="muted">Nenhum técnico alocado ainda.</span>}
      </div>
      {doCampus.length > 0 && (
        <div className="stack">
          <span className="muted">Técnicos do campus {evento.campus}</span>
          <div className="chips">
            {doCampus.map((pessoa) => (
              <button key={pessoa.id} className="btn secondary" type="button" data-testid={`alocar-tecnico-${pessoa.id}`} onClick={() => adicionar(pessoa.id)}>
                + {pessoa.apelido}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="row">
        <select data-testid="seletor-tecnico" value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
          <option value="">Incluir técnico da equipe</option>
          {doCampus.length > 0 && (
            <optgroup label={`Campus ${evento.campus}`}>
              {doCampus.map((pessoa) => <option key={pessoa.id} value={pessoa.id}>{pessoa.apelido} · {pessoa.campus}</option>)}
            </optgroup>
          )}
          {outros.length > 0 && (
            <optgroup label="Demais técnicos">
              {outros.map((pessoa) => <option key={pessoa.id} value={pessoa.id}>{pessoa.apelido} · {pessoa.campus}</option>)}
            </optgroup>
          )}
        </select>
        <button className="btn" type="button" data-testid="confirmar-tecnico" onClick={() => adicionar(escolhido)}>Alocar técnico</button>
      </div>
    </div>
  )
}
