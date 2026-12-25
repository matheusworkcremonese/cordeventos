import { useState } from 'react'
import { STATUS_LABEL, type Solicitacao } from '../types'
import { formatDateBR } from '../lib/dates'
import { sugerirResolucaoDuplicidade, textoInformarSolicitante } from '../lib/duplicidade'
import { ignorarDuplicidade, resolverDuplicidade } from '../services/store'
import { useAppState, useSessao } from '../hooks/useStore'

function Campo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <span className="muted">{rotulo}</span>
      <div>{valor || '—'}</div>
    </div>
  )
}

function ColunaEvento({ evento, pessoasNome }: { evento: Solicitacao; pessoasNome: (id?: string) => string }) {
  return (
    <div className="card stack" data-testid={`duplicidade-coluna-${evento.id}`}>
      <strong>{evento.protocolo}</strong>
      <Campo rotulo="Código / protocolo" valor={`${evento.protocolo}${evento.reservaId ? ` · [${evento.reservaId}]` : ''}`} />
      <Campo rotulo="Nome" valor={evento.nomeEvento} />
      <Campo rotulo="Data / horário" valor={`${formatDateBR(evento.data)} · ${evento.horaInicio} às ${evento.horaFim}`} />
      <Campo rotulo="Local" valor={`${evento.campus} · ${evento.localNome}`} />
      <Campo rotulo="Solicitante" valor={`${evento.solicitanteNome} · ${evento.solicitanteEmail}`} />
      <Campo rotulo="Status" valor={STATUS_LABEL[evento.status]} />
      <Campo rotulo="Produtor" valor={pessoasNome(evento.produtorResponsavelId)} />
      <Campo rotulo="Observações" valor={evento.horarioObservacao || evento.limpezaObs || evento.mobiliarioObs || evento.motivoDevolucao || '—'} />
    </div>
  )
}

export function DuplicidadeModal({
  evento,
  outro,
  onClose,
}: {
  evento: Solicitacao
  outro: Solicitacao
  onClose: () => void
}) {
  const state = useAppState()
  const sessao = useSessao()
  const atualA = state.solicitacoes.find((item) => item.id === evento.id) ?? evento
  const atualB = state.solicitacoes.find((item) => item.id === outro.id) ?? outro
  const sugestao = sugerirResolucaoDuplicidade(atualA, atualB)
  const [aviso, setAviso] = useState<{ assunto: string; corpo: string; mailto: string } | null>(null)
  const [copiado, setCopiado] = useState(false)

  function nomePessoa(id?: string) {
    return state.pessoas.find((pessoa) => pessoa.id === id)?.nome || 'A definir'
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="modal modal-duplicidade stack" data-testid="modal-duplicidade" role="dialog" aria-label="Comparar duplicidade">
        <h2>Comparar possível duplicidade</h2>
        <div className="duplicidade-lado-a-lado">
          <ColunaEvento evento={atualA} pessoasNome={nomePessoa} />
          <ColunaEvento evento={atualB} pessoasNome={nomePessoa} />
        </div>
        <div className="notice" data-testid="sugestao-duplicidade">
          <strong>Sugestão de solução</strong>
          {sugestao.motivo}
        </div>
        {aviso && (
          <div className="card stack" data-testid="aviso-informar-solicitante">
            <strong>Informe o solicitante</strong>
            <p className="muted">O e-mail não é enviado automaticamente. Copie o texto ou abra o cliente de e-mail.</p>
            <pre className="muted" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{aviso.corpo}</pre>
            <div className="row">
              <button className="btn" type="button" data-testid="copiar-aviso-duplicidade" onClick={() => { void navigator.clipboard.writeText(`Assunto: ${aviso.assunto}\n\n${aviso.corpo}`); setCopiado(true) }}>Copiar texto</button>
              <a className="btn secondary" data-testid="mailto-duplicidade" href={aviso.mailto}>Abrir no e-mail</a>
            </div>
            {copiado && <span className="muted">Texto copiado.</span>}
          </div>
        )}
        <div className="row">
          {!aviso && (
            <>
              <button className="btn secondary" type="button" data-testid="ignorar-duplicidade" onClick={() => { ignorarDuplicidade(atualA.id, atualB.id); onClose() }}>Ignorar aviso</button>
              <button className="btn" type="button" data-testid="aplicar-sugestao-duplicidade" onClick={() => {
                const resultado = resolverDuplicidade(atualA.id, atualB.id, sessao)
                if (!resultado) return
                setAviso(textoInformarSolicitante(resultado.duplicado, resultado.principal))
              }}>Aplicar sugestão</button>
            </>
          )}
          <button className="btn ghost" type="button" onClick={onClose}>{aviso ? 'Fechar' : 'Cancelar'}</button>
        </div>
      </div>
    </>
  )
}
