import { describe, expect, it } from 'vitest'
import { navDaPessoa } from '../src/lib/acesso'
import { criarEstadoDemo } from '../src/data/demoSeed'
import { destinoDaRota, portaPersistidaNaoRedireciona, telaDaRota } from '../src/lib/rotasPorta'

describe('navegação sequencial das portas no mesmo localStorage', () => {
  it('abre cada link na tela certa mesmo depois de visitar a agenda de setores', () => {
    let portaSalva = 'equipe'
    const sequencia = ['/agenda-setores', '/', '/solicitar', '/externo', '/']
    const esperado = ['agenda-setores', 'inicio', 'solicitar', 'externo', 'inicio']

    const vistas = sequencia.map((rota) => {
      if (telaDaRota(rota) === 'agenda-setores') portaSalva = 'setor'
      if (telaDaRota(rota) === 'externo') portaSalva = 'externo'
      const destino = portaPersistidaNaoRedireciona(portaSalva, rota)
      return telaDaRota(destino)
    })

    expect(vistas).toEqual(esperado)
    expect(vistas.every((tela) => tela !== 'agenda-setores' || esperado.includes('agenda-setores'))).toBe(true)
    expect(destinoDaRota('/')).toBe('/inicio')
    expect(destinoDaRota('/inicio')).toBe('/inicio')
    expect(telaDaRota('/')).not.toBe('agenda-setores')
    expect(telaDaRota('/solicitar')).toBe('solicitar')
    expect(telaDaRota('/solicitar')).not.toBe('agenda-setores')
    expect(portaPersistidaNaoRedireciona('setor', '/')).toBe('/inicio')
    expect(portaPersistidaNaoRedireciona('setor', '/solicitar')).toBe('/solicitar')
    expect(portaPersistidaNaoRedireciona('setor', '/externo')).toBe('/externo')
    expect(portaPersistidaNaoRedireciona('externo', '/')).toBe('/inicio')
  })

  it('mantém o menu da equipe em /equipe/solicitar e a porta limpa em /solicitar', () => {
    const adriano = criarEstadoDemo().pessoas.find((p) => p.id === 'eq-adriano')!
    const nav = navDaPessoa(adriano)
    expect(nav.map((item) => item.label)).toEqual(['Início', 'Solicitar', 'Fila / Fluxo', 'Agenda', 'Escala', 'Locais / Técnica', 'Formaturas', 'Grandes Eventos', 'Relatórios', 'Cadastros'])
    expect(nav.find((item) => item.label === 'Solicitar')?.to).toBe('/equipe/solicitar')
    expect(telaDaRota('/equipe/solicitar')).toBe('equipe-solicitar')
    expect(telaDaRota('/solicitar')).toBe('solicitar')
    expect(telaDaRota('/meus-pedidos')).toBe('meus-pedidos')
  })
})
