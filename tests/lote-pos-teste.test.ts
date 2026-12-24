import { describe, expect, it } from 'vitest'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { localPorNome } from '../src/data/catalogs'
import { localComFicha } from '../src/data/locaisInfo'
import { podeAcessarRota } from '../src/lib/acesso'
import { campusPadraoDaPessoa, eventoNoCampus, pessoaNoCampus } from '../src/lib/campusPreferencia'
import { adicionarDiaExtra, diasDoEvento, eventoOcorreEm, removerDiaExtra, removerSubatividade } from '../src/lib/diasEvento'
import { dataHojeLocal, rotuloBlocosHorario } from '../src/lib/escalaHorario'
import { eventosDoDia, registroEfetivo } from '../src/lib/jornada'
import { telaDaRota } from '../src/lib/rotasPorta'
import { atualizarFichaLocal, getState } from '../src/services/store'
import type { FichaLocal } from '../src/types'

function fichaBase(localId: string, fotoUrl: string): FichaLocal {
  return { localId, fotoUrl, descricao: 'Foto salva pela equipe', rider: '', estoque: [], manutencao: [], mobiliario: [], relatorios: [] }
}

describe('foto do local na solicitação', () => {
  it('mantém a foto salva ao ler o local em solicitar e externo', () => {
    const local = localPorNome('Anfiteatro Padre Werner')!
    const foto = 'https://cdn.unisinos.example/anfiteatro-salvo.png'
    const fichas = [fichaBase(local.id, foto)]
    const antes = JSON.stringify(fichas)

    const naSolicitacao = localComFicha(local, fichas)
    const noExterno = localComFicha(localPorNome(local.nome)!, fichas)

    expect(naSolicitacao.fotoUrl).toBe(foto)
    expect(noExterno.fotoUrl).toBe(foto)
    expect(JSON.stringify(fichas)).toBe(antes)

    atualizarFichaLocal(local.id, { fotoUrl: foto, descricao: 'Foto salva pela equipe' })
    const persistida = getState().fichasLocal.find((item) => item.localId === local.id)
    expect(persistida?.fotoUrl).toBe(foto)
    expect(localComFicha(local, getState().fichasLocal).fotoUrl).toBe(foto)
    expect(getState().fichasLocal.find((item) => item.localId === local.id)?.fotoUrl).toBe(foto)
  })
})

describe('hoje, horários e campus', () => {
  it('usa a data local real no botão Hoje', () => {
    expect(dataHojeLocal(new Date(2026, 11, 24, 15, 0, 0))).toBe('2026-12-24')
    expect(dataHojeLocal()).toBe(dataHojeLocal(new Date()))
  })

  it('preenche os 4 horários com intervalo padrão', () => {
    const state = criarEstadoDemo()
    const kelly = state.pessoas.find((p) => p.id === 'eq-11')!
    const oito = registroEfetivo(kelly, '2026-12-24', [])
    expect(rotuloBlocosHorario(oito)).toBe('08:00–12:00 · 13:00–17:00')

    const estagiaria = state.pessoas.find((p) => p.apelido === 'Estagiária POA')!
    const seis = registroEfetivo(estagiaria, '2026-12-24', [])
    expect(seis.entrada1).toBe('14:00')
    expect(seis.saida1).toBe('17:00')
    expect(seis.entrada2).toBe('17:15')
    expect(seis.saida2).toBe('20:15')
  })

  it('aplica o campus do colaborador e deixa direção em todos', () => {
    const state = criarEstadoDemo()
    const matheus = state.pessoas.find((p) => p.id === 'eq-16')!
    const claiton = state.pessoas.find((p) => p.id === 'eq-06')!
    const adriano = state.pessoas.find((p) => p.id === 'eq-adriano')!
    expect(campusPadraoDaPessoa(matheus)).toBe('SL')
    expect(campusPadraoDaPessoa(claiton)).toBe('POA')
    expect(campusPadraoDaPessoa(adriano)).toBe('')
    expect(campusPadraoDaPessoa(state.pessoas.find((p) => p.id === 'eq-gustavo')!)).toBe('')
    expect(pessoaNoCampus(matheus, 'SL')).toBe(true)
    expect(pessoaNoCampus(claiton, 'SL')).toBe(false)
    expect(eventoNoCampus({ campus: 'POA' }, 'SL')).toBe(false)
    expect(eventoNoCampus({ campus: 'POA' }, '')).toBe(true)
  })
})

describe('evento com vários dias, subatividade e rotas', () => {
  it('adiciona e remove dias extras e remove subatividade', () => {
    const evento = criarEstadoDemo().solicitacoes.find((item) => item.id === 'sol-11')!
    const comDia = {
      ...evento,
      diasExtras: adicionarDiaExtra(evento, { data: '2027-08-22', horaInicio: '10:00', horaFim: '12:00', observacao: 'Sessão extra' }),
    }
    expect(diasDoEvento(comDia)).toHaveLength(2)
    expect(eventoOcorreEm(comDia, '2027-08-22')).toBe(true)
    expect(eventosDoDia('2027-08-22', [comDia]).some((item) => item.nomeEvento === evento.nomeEvento && item.data === '2027-08-22')).toBe(true)

    const semDia = { ...comDia, diasExtras: removerDiaExtra(comDia.diasExtras, comDia.diasExtras![0].id) }
    expect(semDia.diasExtras).toHaveLength(0)

    const restantes = removerSubatividade(evento.subatividades, 'sub-11-m')
    expect(restantes.some((item) => item.id === 'sub-11-m')).toBe(false)
    expect(restantes).toHaveLength((evento.subatividades ?? []).length - 1)
  })

  it('libera as rotas de tela cheia para a equipe', () => {
    const adriano = criarEstadoDemo().pessoas.find((p) => p.id === 'eq-adriano')!
    const matheus = criarEstadoDemo().pessoas.find((p) => p.id === 'eq-16')!
    expect(telaDaRota('/novo-evento')).toBe('equipe')
    expect(telaDaRota('/evento/sol-11')).toBe('equipe')
    expect(podeAcessarRota(adriano, '/novo-evento')).toBe(true)
    expect(podeAcessarRota(adriano, '/evento/sol-11')).toBe(true)
    expect(podeAcessarRota(matheus, '/novo-evento')).toBe(false)
    expect(podeAcessarRota(matheus, '/evento/sol-11')).toBe(true)
  })
})
