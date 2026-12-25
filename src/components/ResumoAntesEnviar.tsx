export function ResumoAntesEnviar({
  linhas,
  passos,
}: {
  linhas: Array<[string, string]>
  passos: string[]
}) {
  return (
    <div className="stack" data-testid="resumo-antes-enviar">
      <div className="card stack">
        <strong>Resumo antes de enviar</strong>
        <div className="resumo-list">
          {linhas.map(([rotulo, valor]) => (
            <span key={rotulo} style={{ display: 'contents' }}>
              <span>{rotulo}</span><span>{valor}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="card stack" data-testid="proximos-passos">
        <strong>O que acontece depois de enviar?</strong>
        <ol className="proximos-passos">
          {passos.map((passo) => <li key={passo}>{passo}</li>)}
        </ol>
      </div>
    </div>
  )
}
