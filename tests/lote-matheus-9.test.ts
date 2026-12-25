import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { guiasDaPessoa, navDaPessoa, podeAcessarRota } from '../src/lib/acesso'
import { aplicarSugestaoDuplicidade, ignorarAvisoDuplicidade, sugerirResolucaoDuplicidade, textoInformarSolicitante } from '../src/lib/duplicidade'
import { ordenarFormandos } from '../src/lib/formandos'
import { htmlGrandeEventoPdf } from '../src/lib/grandeEventoPdf'
import { marcarLimpezaAposUltimoEvento, statusLimpezaLocal, TEXTO_LIMPEZA_NECESSARIA, TEXTO_LOCAL_LIMPO } from '../src/lib/limpezaLocal'
import { htmlRiderPdf } from '../src/lib/riderPdf'
import { riderExemplo } from '../src/data/locaisInfo'
import { localPorNome } from '../src/data/catalogs'
import { podeVerCadastros } from '../src/lib/permissions'
import { possiveisDuplicatas } from '../src/services/alerts'
import type { FormandoFormatura } from '../src/types'

describe('gestão e acessos restritos', () => {
  it('libera Gestão / Acessos só para coordenador e acima', () => {
    const state = criarEstadoDemo()
    const adriano = state.pessoas.find((p) => p.id === 'eq-adriano')!
    const catia = state.pessoas.find((p) => p.id === 'eq-catia')!
    const gustavo = state.pessoas.find((p) => p.id === 'eq-gustavo')!
    const produtor = state.pessoas.find((p) => p.apelido === 'Kelly')!
    const tecnico = state.pessoas.find((p) => p.apelido === 'Matheus')!
    const estagiaria = state.pessoas.find((p) => p.id === 'eq-poa-est')!

    for (const pessoa of [adriano, catia, gustavo]) {
      expect(podeVerCadastros(pessoa)).toBe(true)
      expect(podeAcessarRota(pessoa, '/cadastros')).toBe(true)
      expect(navDaPessoa(pessoa).some((item) => item.to === '/cadastros')).toBe(true)
    }

    for (const pessoa of [produtor, tecnico, estagiaria]) {
      const comGuia = { ...pessoa, guiasLiberadas: [...pessoa.guiasLiberadas, 'cadastros' as const], gerenciaAcessos: true }
      expect(podeVerCadastros(comGuia)).toBe(false)
      expect(podeAcessarRota(comGuia, '/cadastros')).toBe(false)
      expect(guiasDaPessoa(comGuia)).not.toContain('cadastros')
      expect(navDaPessoa(comGuia).some((item) => item.to === '/cadastros')).toBe(false)
    }
  })
})

describe('limpeza pós-último evento', () => {
  it('marca local limpo quando a limpeza foi solicitada após o último evento', () => {
    const state = criarEstadoDemo()
    const formatura = state.solicitacoes.find((s) => s.id === 'sol-11')!
    const status = statusLimpezaLocal(formatura.localId, state.solicitacoes, formatura)
    expect(status.ultimoEvento?.id).toBe('sol-13')
    expect(status.limpo).toBe(true)
    expect(status.indicador).toBe(TEXTO_LOCAL_LIMPO)
  })

  it('pede solicitação de limpeza quando o último evento do local não teve limpeza depois', () => {
    const state = criarEstadoDemo()
    const proximo = state.solicitacoes.find((s) => s.id === 'sol-18')!
    const status = statusLimpezaLocal(proximo.localId, state.solicitacoes, proximo)
    expect(status.ultimoEvento).toBeTruthy()
    expect(status.limpo).toBe(false)
    expect(status.indicador).toBe(TEXTO_LIMPEZA_NECESSARIA)

    const atualizados = marcarLimpezaAposUltimoEvento(state.solicitacoes, proximo.localId, '2027-08-18T21:00:00', proximo)
    const depois = statusLimpezaLocal(proximo.localId, atualizados, proximo)
    expect(depois.limpo).toBe(true)
    expect(depois.indicador).toBe(TEXTO_LOCAL_LIMPO)
  })
})

describe('duplicidade lado a lado', () => {
  it('ignora o aviso e deixa de apontar o par', () => {
    const state = criarEstadoDemo()
    const original = state.solicitacoes.find((s) => s.id === 'sol-12')!
    const duplicado = state.solicitacoes.find((s) => s.id === 'sol-16')!
    expect(possiveisDuplicatas(original, state.solicitacoes).some((d) => d.id === 'sol-16')).toBe(true)
    const ignoradas = ignorarAvisoDuplicidade(state.duplicidadesIgnoradas, original.id, duplicado.id)
    expect(possiveisDuplicatas(original, state.solicitacoes, ignoradas)).toHaveLength(0)
  })

  it('aplica a sugestão cancelando o duplicado e mantendo o principal', () => {
    const state = criarEstadoDemo()
    const original = state.solicitacoes.find((s) => s.id === 'sol-12')!
    const duplicado = state.solicitacoes.find((s) => s.id === 'sol-16')!
    const sugestao = sugerirResolucaoDuplicidade(original, duplicado)
    expect(sugestao.principal.id).toBe('sol-12')
    expect(sugestao.duplicado.id).toBe('sol-16')
    const eventos = aplicarSugestaoDuplicidade(state.solicitacoes, sugestao.principal.id, sugestao.duplicado.id, '2027-08-18T12:00:00', { id: 'eq-adriano', nome: 'Adriano' })
    expect(eventos.find((s) => s.id === 'sol-12')?.status).toBe('confirmado')
    expect(eventos.find((s) => s.id === 'sol-16')?.status).toBe('cancelado')
    const aviso = textoInformarSolicitante(sugestao.duplicado, sugestao.principal)
    expect(aviso.mailto.startsWith('mailto:')).toBe(true)
    expect(aviso.corpo).toContain('CE-2027-0016')
    expect(aviso.corpo).toContain('CE-2027-0012')
  })
})

describe('ordenação de formandos', () => {
  const formandos: FormandoFormatura[] = [
    { id: 'f2', nome: 'Bruno Henrique Alves', turma: 'Direito B', musica: 'Hino', status: 'Presente' },
    { id: 'f1', nome: 'Ana Clara Mendes', turma: 'Direito A', musica: 'Tema', status: 'Pendente' },
    { id: 'f4', nome: 'Diego Martins', turma: 'Direito B', musica: 'Marcha', status: 'Pendente' },
    { id: 'f3', nome: 'Camila Rocha', turma: 'Direito A', musica: 'Canção', status: 'Cancelado' },
  ]

  it('ordena por nome de A a Z', () => {
    expect(ordenarFormandos(formandos, 'nome').map((f) => f.nome)).toEqual([
      'Ana Clara Mendes',
      'Bruno Henrique Alves',
      'Camila Rocha',
      'Diego Martins',
    ])
  })

  it('ordena por turma mantendo a ordem original dentro da turma', () => {
    expect(ordenarFormandos(formandos, 'turma').map((f) => f.id)).toEqual(['f1', 'f3', 'f2', 'f4'])
  })

  it('ordena por turma e depois por nome', () => {
    expect(ordenarFormandos(formandos, 'turma_nome').map((f) => `${f.turma}:${f.nome}`)).toEqual([
      'Direito A:Ana Clara Mendes',
      'Direito A:Camila Rocha',
      'Direito B:Bruno Henrique Alves',
      'Direito B:Diego Martins',
    ])
  })
})

describe('rider e PDF de grande evento', () => {
  it('tira o 220V fixo da categoria e leva a voltagem para cada equipamento', () => {
    const local = localPorNome('Anfiteatro Padre Werner')!
    const itens = riderExemplo(local)
    expect(itens.every((item) => item.categoria !== 'Palco e Energia (220V)')).toBe(true)
    expect(itens.some((item) => item.categoria === 'Palco e Energia')).toBe(true)
    expect(itens.every((item) => item.voltagem)).toBe(true)
    const html = htmlRiderPdf(local, 'Anfiteatro principal', '/foto.svg', itens)
    expect(html).toContain('Palco e Energia')
    expect(html).not.toContain('Palco e Energia (220V)')
    expect(html).toContain('Voltagem')
  })

  it('gera PDF de grande evento com orçamentos, RM e resumo executivo', () => {
    const state = criarEstadoDemo()
    const evento = state.solicitacoes.find((s) => s.id === 'sol-04')!
    const controle = state.grandesEventos.find((g) => g.solicitacaoId === 'sol-04')!
    const html = htmlGrandeEventoPdf(evento, controle, state.pessoas)
    expect(html).toContain('Aula Magna 2027/1')
    expect(html).toContain('Orçamentos / cotações')
    expect(html).toContain('RM / solicitações')
    expect(html).toContain('Resumo executivo')
    expect(html).toContain('Marketing, Financeiro e Suprimentos')
    expect(html).toContain('Áudio POA')
    expect(html).toContain('RM-2027-014')
  })
})
