import { useMemo, useState } from 'react'
import {
  campusCompativel,
  ehProdutorDoEvento,
  pessoasAlocadas,
  type PapelEquipeEvento,
} from '../lib/equipeEvento'
import { alocarPessoaNoEvento, removerPessoaDoEvento } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'
import type { Pessoa, Solicitacao } from '../types'

export function EquipeAlocada({ evento }: { evento: Solicitacao }) {
  const state = useAppState()
  const sessao = useSessao()
  const [aba, setAba] = useState<PapelEquipeEvento>('produtor')
  const [escolhido, setEscolhido] = useState('')
  const produtores = useMemo(
    () => state.pessoas.filter((pessoa) => ehProdutorDoEvento(pessoa) && pessoa.ativo !== false && pessoa.statusAcesso !== 'desligado'),
    [state.pessoas],
  )
  const tecnicos = useMemo(
    () => state.pessoas.filter((pessoa) => pessoa.papel === 'tecnico' && pessoa.ativo !== false && pessoa.statusAcesso !== 'desligado'),
    [state.pessoas],
  )
  const alocadosProdutores = pessoasAlocadas(evento, state.pessoas, 'produtor')
  const alocadosTecnicos = pessoasAlocadas(evento, state.pessoas, 'tecnico')
  const equipe = aba === 'produtor' ? produtores : tecnicos
  const alocados = aba === 'produtor' ? alocadosProdutores : alocadosTecnicos
  const alocadosIds = new Set(alocados.map((pessoa) => pessoa.id))
  const disponiveis = equipe.filter((pessoa) => !alocadosIds.has(pessoa.id))
  const doCampus = disponiveis.filter((pessoa) => campusCompativel(pessoa, evento))
  const outros = disponiveis.filter((pessoa) => !campusCompativel(pessoa, evento))
  const rotulo = aba === 'produtor' ? 'Produtor(es)' : 'Técnico(s)'

  function adicionar(id: string) {
    if (!id) return
    alocarPessoaNoEvento(evento.id, id, aba, sessao)
    setEscolhido('')
  }

  return (
    <div className="card stack alocar-tecnicos" data-testid="equipe-alocada">
      <strong>Equipe alocada no evento</strong>
      <p className="muted">Inclua ou remova com um clique. A alocação fica no evento e na operação do dia / Escala.</p>
      <div className="row" data-testid="abas-equipe-alocada">
        <button className={`btn ${aba === 'produtor' ? '' : 'secondary'}`} type="button" data-testid="aba-produtores" onClick={() => { setAba('produtor'); setEscolhido('') }}>
          Produtor(es) ({alocadosProdutores.length})
        </button>
        <button className={`btn ${aba === 'tecnico' ? '' : 'secondary'}`} type="button" data-testid="aba-tecnicos" onClick={() => { setAba('tecnico'); setEscolhido('') }}>
          Técnico(s) ({alocadosTecnicos.length})
        </button>
      </div>
      <div className="chips" data-testid={aba === 'produtor' ? 'produtores-alocados' : 'tecnicos-alocados'}>
        {alocados.map((pessoa) => (
          <span key={pessoa.id} className="chip on" data-testid={`${aba}-chip-${pessoa.id}`}>
            {pessoa.apelido} · {pessoa.campus}
            <button className="btn ghost" type="button" data-testid={`remover-${aba}-${pessoa.id}`} onClick={() => removerPessoaDoEvento(evento.id, pessoa.id, aba, sessao)}>Remover</button>
          </span>
        ))}
        {!alocados.length && <span className="muted">Nenhum {aba === 'produtor' ? 'produtor' : 'técnico'} alocado ainda.</span>}
      </div>
      {doCampus.length > 0 && (
        <div className="stack">
          <span className="muted">{rotulo} do campus {evento.campus}</span>
          <div className="chips">
            {doCampus.map((pessoa) => (
              <button key={pessoa.id} className="btn secondary" type="button" data-testid={`alocar-${aba}-${pessoa.id}`} onClick={() => adicionar(pessoa.id)}>
                + {pessoa.apelido}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="row">
        <select data-testid={`seletor-${aba}`} value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
          <option value="">Incluir {aba === 'produtor' ? 'produtor' : 'técnico'} da equipe</option>
          {doCampus.length > 0 && (
            <optgroup label={`Campus ${evento.campus}`}>
              {doCampus.map((pessoa) => <option key={pessoa.id} value={pessoa.id}>{pessoa.apelido} · {pessoa.campus}</option>)}
            </optgroup>
          )}
          {outros.length > 0 && (
            <optgroup label="Demais da equipe">
              {outros.map((pessoa) => <option key={pessoa.id} value={pessoa.id}>{pessoa.apelido} · {pessoa.campus}</option>)}
            </optgroup>
          )}
        </select>
        <button className="btn" type="button" data-testid={`confirmar-${aba}`} onClick={() => adicionar(escolhido)}>
          Alocar {aba === 'produtor' ? 'produtor' : 'técnico'}
        </button>
      </div>
    </div>
  )
}

export function tecnicosAlocados(evento: Solicitacao, pessoas: Pessoa[]): Pessoa[] {
  return pessoasAlocadas(evento, pessoas, 'tecnico')
}
