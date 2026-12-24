import { useState } from 'react'
import { LOCAIS_POA, LOCAIS_SL, TIPOS_PARTICIPACAO, type IntakeField as Campo } from '../config/intakeSchema'
import { localPorValorFormulario } from '../data/locaisInfo'
import { LocalModal } from './LocalModal'
import { linhasCorpoDocente, linhasFornecedores, linhasProgramacao } from '../lib/intakeFlow'
import type { IntakeAnswers, IntakeValue, LinhaCorpoDocente, LinhaFornecedor, LinhaProgramacao } from '../types'

const PROGRAMACAO_VAZIA: LinhaProgramacao = { nome: '', data: '', inicio: '', fim: '', local: '', palestrante: '', mediador: '' }
const DOCENTE_VAZIO: LinhaCorpoDocente = { ra: '', nome: '', email: '', tipoParticipacao: '', cargaHoraria: '' }
const FORNECEDOR_VAZIO: LinhaFornecedor = { empresa: '', funcionarios: '', rg: '', modeloPlaca: '', horarioChegada: '' }

export function opcoesDoCampo(field: Campo, answers: IntakeAnswers): { value: string; label: string }[] {
  if (field.id === 'campus') {
    if (answers.formato === 'Online') return [{ value: 'Online', label: 'Online' }]
    const presenciais = [
      { value: 'São Leopoldo', label: 'São Leopoldo' },
      { value: 'Porto Alegre', label: 'Porto Alegre' },
    ]
    return answers.formato === 'Híbrido' ? [...presenciais, { value: 'Online', label: 'Online' }] : presenciais
  }
  if (field.id === 'localOficial') {
    const lista = answers.campus === 'Porto Alegre' ? LOCAIS_POA : LOCAIS_SL
    return lista.map((item) => ({ value: item.value, label: item.label }))
  }
  return field.options ?? []
}

export function IntakeField({
  field, value, answers, onChange,
}: {
  field: Campo
  value: IntakeValue | undefined
  answers: IntakeAnswers
  onChange: (id: string, value: IntakeValue) => void
}) {
  if (field.type === 'aviso') {
    return <div className="aviso-seguranca" style={{ gridColumn: '1 / -1' }}>{field.label}</div>
  }
  if (field.type === 'link') {
    return (
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <a href={field.href} target="_blank" rel="noreferrer">{field.label}</a>
      </div>
    )
  }
  if (field.type === 'checkbox') {
    return (
      <label className="field" style={{ gridColumn: '1 / -1' }}>
        <span>
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(field.id, e.target.checked)} /> {field.label}
        </span>
        {field.help && <span className="help">{field.help}</span>}
      </label>
    )
  }
  if (field.type === 'multiselect') {
    const marcados = Array.isArray(value) ? value as string[] : []
    return (
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <label>{field.label}{field.required ? ' *' : ''}</label>
        <div className="chips">
          {opcoesDoCampo(field, answers).map((opcao) => {
            const ativo = marcados.includes(opcao.value)
            return (
              <label key={opcao.value} className={`chip ${ativo ? 'on' : ''}`}>
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={() => onChange(field.id, ativo ? marcados.filter((item) => item !== opcao.value) : [...marcados, opcao.value])}
                />
                {opcao.label}
              </label>
            )
          })}
        </div>
        {field.help && <span className="help">{field.help}</span>}
      </div>
    )
  }
  if (field.type === 'programacao') {
    const linhas = linhasProgramacao(value)
    const atuais = linhas.length ? linhas : [{ ...PROGRAMACAO_VAZIA }]
    return (
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <label>{field.label}{field.required ? ' *' : ''}</label>
        {field.help && <span className="help">{field.help}</span>}
        <div className="table-wrap">
          <table className="intake-table">
            <thead>
              <tr>
                <th>Nome da atividade</th><th>Data</th><th>Início</th><th>Fim</th><th>Local</th><th>Palestrante</th><th>Mediador</th><th></th>
              </tr>
            </thead>
            <tbody>
              {atuais.map((linha, idx) => (
                <tr key={idx}>
                  {(['nome', 'data', 'inicio', 'fim', 'local', 'palestrante', 'mediador'] as const).map((chave) => (
                    <td key={chave}>
                      <input
                        type={chave === 'data' ? 'date' : chave === 'inicio' || chave === 'fim' ? 'time' : 'text'}
                        value={linha[chave]}
                        onChange={(e) => {
                          const prox = atuais.map((item, i) => i === idx ? { ...item, [chave]: e.target.value } : item)
                          onChange(field.id, prox)
                        }}
                      />
                    </td>
                  ))}
                  <td><button className="btn ghost" type="button" onClick={() => onChange(field.id, atuais.filter((_, i) => i !== idx))}>Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn secondary" type="button" onClick={() => onChange(field.id, [...atuais, { ...PROGRAMACAO_VAZIA }])}>Adicionar atividade</button>
      </div>
    )
  }
  if (field.type === 'corpoDocente') {
    const linhas = linhasCorpoDocente(value)
    return (
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <label>{field.label}</label>
        {field.help && <span className="help">{field.help}</span>}
        <div className="table-wrap">
          <table className="intake-table">
            <thead>
              <tr>
                <th>RA</th><th>Nome completo</th><th>E-mail</th><th>Tipo de participação</th><th>Carga horária</th><th></th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((linha, idx) => (
                <tr key={idx}>
                  <td><input value={linha.ra} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, ra: e.target.value } : item))} /></td>
                  <td><input value={linha.nome} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, nome: e.target.value } : item))} /></td>
                  <td><input value={linha.email} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, email: e.target.value } : item))} /></td>
                  <td>
                    <select value={linha.tipoParticipacao} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, tipoParticipacao: e.target.value } : item))}>
                      <option value="">Selecione</option>
                      {TIPOS_PARTICIPACAO.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
                    </select>
                  </td>
                  <td><input value={linha.cargaHoraria} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, cargaHoraria: e.target.value } : item))} /></td>
                  <td><button className="btn ghost" type="button" onClick={() => onChange(field.id, linhas.filter((_, i) => i !== idx))}>Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn secondary" type="button" onClick={() => onChange(field.id, [...linhas, { ...DOCENTE_VAZIO }])}>Adicionar docente</button>
      </div>
    )
  }
  if (field.type === 'fornecedores') {
    const linhas = linhasFornecedores(value)
    return (
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <label>{field.label}</label>
        {field.help && <span className="help">{field.help}</span>}
        {linhas.map((linha, idx) => (
          <div key={idx} className="grid-2 fornecedor-linha">
            <input placeholder="Empresa" value={linha.empresa} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, empresa: e.target.value } : item))} />
            <input placeholder="Funcionários" value={linha.funcionarios} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, funcionarios: e.target.value } : item))} />
            <input placeholder="RG" value={linha.rg} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, rg: e.target.value } : item))} />
            <input placeholder="Modelo / placa" value={linha.modeloPlaca} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, modeloPlaca: e.target.value } : item))} />
            <input placeholder="Horário previsto de chegada" value={linha.horarioChegada} onChange={(e) => onChange(field.id, linhas.map((item, i) => i === idx ? { ...item, horarioChegada: e.target.value } : item))} />
            <button className="btn ghost" type="button" onClick={() => onChange(field.id, linhas.filter((_, i) => i !== idx))}>Remover</button>
          </div>
        ))}
        <button className="btn secondary" type="button" onClick={() => onChange(field.id, [...linhas, { ...FORNECEDOR_VAZIO }])}>Adicionar fornecedor</button>
      </div>
    )
  }
  if (field.type === 'arquivos') {
    const nomes = Array.isArray(value) ? value as string[] : []
    return (
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <label htmlFor={field.id}>{field.label}</label>
        <input
          id={field.id}
          type="file"
          accept="application/pdf"
          multiple
          onChange={(e) => {
            const arquivos = Array.from(e.target.files ?? []).slice(0, 3).map((arquivo) => arquivo.name)
            onChange(field.id, arquivos)
          }}
        />
        {nomes.length > 0 && <span className="help">{nomes.join(' · ')}</span>}
        {field.help && <span className="help">{field.help}</span>}
      </div>
    )
  }

  const largo = field.type === 'textarea' || field.type === 'simnao'
  return (
    <div className="field" style={largo ? { gridColumn: '1 / -1' } : undefined}>
      <label htmlFor={field.id}>{field.label}{field.required ? ' *' : ''}</label>
      {field.type === 'textarea' ? (
        <textarea id={field.id} rows={field.maxLines ?? 3} value={String(value ?? '')} placeholder={field.placeholder} onChange={(e) => onChange(field.id, e.target.value)} />
      ) : field.type === 'select' || field.type === 'simnao' ? (
        <LocalSelect fieldId={field.id} value={String(value ?? '')} answersCampus={String(answers.campus ?? '')} mostrarLocal={field.id === 'localOficial'} opcoes={opcoesDoCampo(field, answers)} onChange={(v) => onChange(field.id, v)} />
      ) : (
        <input
          id={field.id}
          type={field.type}
          value={String(value ?? '')}
          placeholder={field.placeholder}
          onChange={(e) => onChange(field.id, field.type === 'number' ? Number(e.target.value) : e.target.value)}
        />
      )}
      {field.help && <span className="help">{field.help}</span>}
    </div>
  )
}

function LocalSelect({
  fieldId, value, answersCampus, mostrarLocal, opcoes, onChange,
}: {
  fieldId: string
  value: string
  answersCampus: string
  mostrarLocal: boolean
  opcoes: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  const [aberto, setAberto] = useState(false)
  const local = mostrarLocal && value && value !== 'outra' ? localPorValorFormulario(value, answersCampus) : undefined
  return (
    <>
      <div className="row">
        <select id={fieldId} value={value} onChange={(e) => {
          onChange(e.target.value)
          if (mostrarLocal && e.target.value && e.target.value !== 'outra') setAberto(true)
        }}>
          <option value="">Selecione</option>
          {opcoes.map((opcao) => <option key={opcao.value} value={opcao.value}>{opcao.label}</option>)}
        </select>
        {local && <button className="btn secondary" type="button" onClick={() => setAberto(true)}>Ver local</button>}
      </div>
      {aberto && local && <LocalModal local={local} onClose={() => setAberto(false)} />}
    </>
  )
}
