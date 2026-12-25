import { mensagemLotacao, textoCapacidade } from '../lib/publicoEvento'

export function PainelPublico({
  total,
  capacidade,
}: {
  total: number
  capacidade: number | null
}) {
  const capacidadeTexto = textoCapacidade(capacidade)
  const lotacao = mensagemLotacao(total, capacidade)
  return (
    <div className="painel-publico" data-testid="painel-publico" style={{ gridColumn: '1 / -1' }}>
      {capacidadeTexto && <p data-testid="capacidade-local">{capacidadeTexto}</p>}
      <p className="total-participantes" data-testid="total-participantes">Total previsto de participantes: {total}</p>
      {lotacao && <div className="aviso-lotacao" data-testid="aviso-lotacao">{lotacao}</div>}
    </div>
  )
}
