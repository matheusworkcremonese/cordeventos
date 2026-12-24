import type { DiaEvento } from '../types'

export function DiasEventoEditor({
  dias,
  onChange,
  podeEditar = true,
}: {
  dias: DiaEvento[]
  onChange: (dias: DiaEvento[]) => void
  podeEditar?: boolean
}) {
  function atualizar(id: string, patch: Partial<DiaEvento>) {
    onChange(dias.map((dia) => (dia.id === id ? { ...dia, ...patch } : dia)))
  }

  return (
    <div className="stack" data-testid="dias-evento">
      <strong>Dias do evento</strong>
      {dias.map((dia, indice) => (
        <div className="grid-2" key={dia.id} data-testid={`dia-evento-${indice}`}>
          <div className="field"><label>Data</label><input type="date" value={dia.data} disabled={!podeEditar} onChange={(e) => atualizar(dia.id, { data: e.target.value })} /></div>
          <div className="field"><label>Horário início</label><input type="time" value={dia.horaInicio} disabled={!podeEditar} onChange={(e) => atualizar(dia.id, { horaInicio: e.target.value })} /></div>
          <div className="field"><label>Horário fim</label><input type="time" value={dia.horaFim} disabled={!podeEditar} onChange={(e) => atualizar(dia.id, { horaFim: e.target.value })} /></div>
          <div className="field"><label>Observação</label><input value={dia.observacao ?? ''} disabled={!podeEditar} onChange={(e) => atualizar(dia.id, { observacao: e.target.value })} placeholder="Opcional" /></div>
          {podeEditar && indice > 0 && (
            <button className="btn secondary" type="button" data-testid={`remover-dia-${indice}`} onClick={() => onChange(dias.filter((item) => item.id !== dia.id))}>Remover dia</button>
          )}
        </div>
      ))}
      {podeEditar && (
        <button className="btn secondary" type="button" data-testid="adicionar-dia" onClick={() => {
          const base = dias[dias.length - 1]
          onChange([...dias, {
            id: `dia-${crypto.randomUUID().slice(0, 8)}`,
            data: base?.data ?? '',
            horaInicio: base?.horaInicio ?? '09:00',
            horaFim: base?.horaFim ?? '11:00',
            observacao: '',
          }])
        }}>Adicionar dia</button>
      )}
    </div>
  )
}

export function separarDias(dias: DiaEvento[]): { principal: DiaEvento; extras: DiaEvento[] } {
  const [principal, ...extras] = dias
  return {
    principal: principal ?? { id: 'dia-principal', data: '', horaInicio: '09:00', horaFim: '11:00' },
    extras: extras.filter((dia) => dia.data),
  }
}
