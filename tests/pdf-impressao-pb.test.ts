import { describe, expect, it } from 'vitest'
import { localPorNome } from '../src/data/catalogs'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { riderExemplo } from '../src/data/locaisInfo'
import { htmlFormandosPdf } from '../src/lib/formandosPdf'
import { htmlGrandeEventoPdf } from '../src/lib/grandeEventoPdf'
import { htmlRiderPdf } from '../src/lib/riderPdf'
import type { FormandoFormatura } from '../src/types'

const formandos: FormandoFormatura[] = [
  { id: 'f1', nome: 'Ana Clara Mendes', turma: 'Direito A', musica: 'Tema da turma', status: 'Pendente' },
  { id: 'f2', nome: 'Bruno Henrique Alves', turma: 'Direito B', musica: 'Hino da formatura', status: 'Presente' },
  { id: 'f3', nome: 'Camila Rocha', turma: 'Direito A', musica: 'Canção do curso', status: 'Cancelado' },
]

function assertPadraoImpressaoPb(html: string) {
  expect(html).toContain('print-color-adjust: exact')
  expect(html).toContain('-webkit-print-color-adjust: exact')
  expect(html).toContain('tbody tr:nth-child(odd) { background: #FFFFFF; }')
  expect(html).toContain('tbody tr:nth-child(even) { background: #E5E7EB; }')
  expect(html).toContain('border: 1px solid #9CA3AF')
}

describe('impressão P&B dos PDFs', () => {
  it('aplica zebra, print-color-adjust e símbolos de status no PDF de formandos', () => {
    const html = htmlFormandosPdf({
      nomeEvento: 'Formatura Escola de Direito 2027/1',
      data: '2027-08-20',
      localNome: 'Anfiteatro Padre Werner',
      campus: 'SL',
      protocolo: 'CE-2027-0011',
    }, formandos, 'nome')
    assertPadraoImpressaoPb(html)
    expect(html).toContain('✓ Presente')
    expect(html).toContain('✕ Cancelado')
    expect(html).toContain('○ Pendente')
    expect(html).toContain('font-weight: 700')
    expect(html).toContain('border: 1.5px solid #111827')
    expect(html).toContain('border: 1.5px dashed #374151')
    expect(html).toContain('text-decoration: line-through')
    expect(html).toContain('border: 1px solid #6B7280')
    expect(html).toContain('class="status-badge status-presente"')
    expect(html).toContain('class="status-badge status-cancelado"')
    expect(html).toContain('class="status-badge status-pendente"')
    expect(html).toContain('zebra-impar')
    expect(html).toContain('zebra-par')
  })

  it('aplica o padrão P&B no PDF do Rider', () => {
    const local = localPorNome('Anfiteatro Padre Werner')!
    const html = htmlRiderPdf(local, 'Anfiteatro principal', '/foto.svg', riderExemplo(local))
    assertPadraoImpressaoPb(html)
    expect(html).toContain('badge-voltagem')
    expect(html).toContain('border: 1.5px solid #111827')
    expect(html).toContain('zebra-impar')
    expect(html).toContain('zebra-par')
  })

  it('aplica o padrão P&B e badges de alto contraste no PDF de Grandes Eventos', () => {
    const state = criarEstadoDemo()
    const evento = state.solicitacoes.find((item) => item.id === 'sol-04')!
    const controle = state.grandesEventos.find((item) => item.solicitacaoId === 'sol-04')!
    const html = htmlGrandeEventoPdf(evento, controle, state.pessoas)
    assertPadraoImpressaoPb(html)
    expect(html).toContain('○ Em cotação')
    expect(html).toContain('○ Aguardando aprovação')
    expect(html).toContain('class="status-badge status-andamento"')
    expect(html).toContain('zebra-impar')
    expect(html).toContain('zebra-par')
  })
})
