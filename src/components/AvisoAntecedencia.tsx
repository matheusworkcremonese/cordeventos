import { AVISO_ABERTURA } from '../config/intakeSchema'
import { datasComAntecedenciaCurta } from '../lib/antecedencia'

export function AvisoAntecedencia({ datas, informativo = false }: { datas: Array<string | undefined>; informativo?: boolean }) {
  const proximas = datasComAntecedenciaCurta(datas)
  if (!proximas.length) return null
  return (
    <div className="aviso-antecedencia" data-testid="aviso-antecedencia" style={{ gridColumn: '1 / -1' }}>
      <strong>{informativo ? 'Aviso: data muito próxima' : 'Data muito próxima'}</strong>
      <p>A data informada está com menos de 10 dias. O prazo mínimo recomendado é de 10 dias de antecedência. O envio continua liberado em caso excepcional.</p>
      <p>{AVISO_ABERTURA.sl}</p>
      <p>{AVISO_ABERTURA.poa}</p>
    </div>
  )
}
