import type { FiltroCampus } from '../lib/campusPreferencia'

export function SeletorCampus({ valor, onChange }: { valor: FiltroCampus; onChange: (valor: FiltroCampus) => void }) {
  return (
    <div className="row seletor-campus" data-testid="seletor-campus">
      <button className={`btn ${valor === 'SL' ? '' : 'secondary'}`} type="button" data-testid="campus-sl" onClick={() => onChange('SL')}>SL</button>
      <button className={`btn ${valor === 'POA' ? '' : 'secondary'}`} type="button" data-testid="campus-poa" onClick={() => onChange('POA')}>POA</button>
      <button className={`btn ${valor === '' ? '' : 'secondary'}`} type="button" data-testid="campus-todos" onClick={() => onChange('')}>Todos os campi</button>
    </div>
  )
}
