import { addDays, formatDateBR, startOfWeekMonday, timeToMinutes } from './dates'
import { avaliar5x2, bancoAcumuladoMin, conflitoAula, formatMinutos, statusDoDia } from './jornada'
import type { EscalaDia, NivelAtencao, Pessoa, Solicitacao } from '../types'

export interface CargaContinua {
  eventoId: string
  eventoNome: string
  nivel: NivelAtencao
  janelaInicio: string
  janelaFim: string
  peso: number
}

export interface SugestaoPessoa {
  pessoa: Pessoa
  pontuacao: number
  disponivel: boolean
  motivos: string[]
  cargaNoDia: number
  cargasContinuas: CargaContinua[]
}

const PESO_ATENCAO: Record<NivelAtencao, number> = {
  normal: 1,
  moderada: 2,
  alta: 4,
}

const INDISPONIVEL = new Set(['folga', 'ferias', 'folga_obrigatoria', 'atestado', 'licenca', 'banco_horas'])

export function janelaAtencao(evento: Pick<Solicitacao, 'data' | 'janelaAntes' | 'janelaDepois'>): { inicio: string; fim: string } {
  return {
    inicio: addDays(evento.data, -Math.max(0, evento.janelaAntes)),
    fim: addDays(evento.data, Math.max(0, evento.janelaDepois)),
  }
}

export function cargasContinuasDoProdutor(
  pessoaId: string,
  data: string,
  eventos: Solicitacao[],
): CargaContinua[] {
  return eventos
    .filter((e) => e.produtorResponsavelId === pessoaId && e.status !== 'cancelado' && e.status !== 'concluido')
    .filter((e) => e.ehFormatura || e.nivelAtencao !== 'normal' || e.janelaAntes > 0 || e.janelaDepois > 0)
    .map((e) => {
      const janela = janelaAtencao(e)
      return { evento: e, janela }
    })
    .filter(({ janela }) => data >= janela.inicio && data <= janela.fim)
    .map(({ evento, janela }) => ({
      eventoId: evento.id,
      eventoNome: evento.nomeEvento,
      nivel: evento.nivelAtencao,
      janelaInicio: janela.inicio,
      janelaFim: janela.fim,
      peso: PESO_ATENCAO[evento.nivelAtencao] + (evento.data === data ? 1 : 0),
    }))
}

export function eventosNoDia(pessoaId: string, data: string, eventos: Solicitacao[]): Solicitacao[] {
  return eventos.filter((e) => {
    if (e.data !== data || e.status === 'cancelado') return false
    return e.equipeExecucaoIds.includes(pessoaId) || e.produtorResponsavelId === pessoaId || e.tecnicoResponsavelId === pessoaId
  })
}

function sobrepoeHorario(aIni: string, aFim: string, bIni: string, bFim: string): boolean {
  return timeToMinutes(aIni) < timeToMinutes(bFim) && timeToMinutes(bIni) < timeToMinutes(aFim)
}

export function sugerirEquipeExecucao(opts: {
  evento: Solicitacao
  pessoas: Pessoa[]
  eventos: Solicitacao[]
  escala: EscalaDia[]
}): SugestaoPessoa[] {
  const { evento, pessoas, eventos, escala } = opts
  const candidatos = pessoas.filter((p) => p.ativo && (p.papel === 'produtor' || p.papel === 'tecnico' || p.papel === 'responsavel_escala' || p.papel === 'coordenador'))

  const ranked = candidatos.map((pessoa) => {
    const motivos: string[] = []
    let pontuacao = 100
    let disponivel = true

    const dia = escala.find((d) => d.pessoaId === pessoa.id && d.data === evento.data)
    const status = statusDoDia(dia, pessoa, evento.data)
    if (status !== 'trabalho' || (dia && INDISPONIVEL.has(dia.tipo))) {
      disponivel = false
      pontuacao -= 80
      const label = status === 'ausencia' ? 'De férias' : status === 'compensacao' ? 'Compensação de banco de horas' : 'De folga'
      motivos.push(label)
    }

    if (pessoa.campus !== 'Ambos' && evento.campus !== 'Online' && evento.campus !== 'Fora da sede' && pessoa.campus !== evento.campus) {
      pontuacao -= 15
      motivos.push(`Campus habitual ${pessoa.campus}`)
    }

    if (conflitoAula(pessoa, evento.data, evento.horaInicio, evento.horaFim)) {
      pontuacao -= 40
      motivos.push('Aula neste turno/noite — avaliar antes de escalar')
    }

    const noDia = eventosNoDia(pessoa.id, evento.data, eventos).filter((e) => e.id !== evento.id)
    const conflitoHora = noDia.find((e) => sobrepoeHorario(evento.horaInicio, evento.horaFim, e.horaInicio, e.horaFim))
    if (conflitoHora) {
      disponivel = false
      pontuacao -= 50
      motivos.push(`Já alocado em ${conflitoHora.nomeEvento} no mesmo horário`)
    } else if (noDia.length) {
      pontuacao -= noDia.length * 12
      motivos.push(`${noDia.length} evento(s) no mesmo dia`)
    }

    const cargas = cargasContinuasDoProdutor(pessoa.id, evento.data, eventos).filter((c) => c.eventoId !== evento.id)
    const pesoCarga = cargas.reduce((acc, c) => acc + c.peso, 0)
    if (cargas.length) {
      pontuacao -= pesoCarga * 10
      for (const c of cargas) {
        const alta = c.nivel === 'alta' ? 'Carga alta' : 'Carga moderada'
        motivos.push(`${alta}: cuidando de documentação de ${c.eventoNome} (${formatDateBR(c.janelaInicio)}–${formatDateBR(c.janelaFim)})`)
      }
    }

    const banco = bancoAcumuladoMin(pessoa, escala)
    if (banco >= 240) {
      pontuacao -= 18
      motivos.push(`Banco de horas alto (${formatMinutos(banco)})`)
    } else if (banco <= -120) {
      motivos.push(`Banco de horas negativo (${formatMinutos(banco)})`)
    }

    const semana = startOfWeekMonday(evento.data)
    const diasSemana = Array.from({ length: 7 }, (_, i) => addDays(semana, i))
    const regra = avaliar5x2(pessoa, escala, diasSemana)
    if (!regra.ok) {
      pontuacao -= 16
      motivos.push(`5x2 em atenção: ${regra.label}`)
    }

    if (disponivel && !cargas.length && !noDia.length && status === 'trabalho') {
      motivos.push('Disponível — carga leve')
    }

    const cargaNoDia = noDia.length + pesoCarga
    return { pessoa, pontuacao, disponivel, motivos, cargaNoDia, cargasContinuas: cargas }
  })

  return ranked.sort((a, b) => {
    if (a.disponivel !== b.disponivel) return a.disponivel ? -1 : 1
    return b.pontuacao - a.pontuacao
  })
}

export function resumoCargaPessoa(pessoaId: string, data: string, eventos: Solicitacao[], escala: EscalaDia[]): string {
  const dia = escala.find((d) => d.pessoaId === pessoaId && d.data === data)
  if (dia && INDISPONIVEL.has(dia.tipo)) {
    return dia.tipo === 'ferias' ? 'De férias' : dia.tipo === 'banco_horas' ? 'Compensação' : 'De folga/férias'
  }
  const cargas = cargasContinuasDoProdutor(pessoaId, data, eventos)
  if (cargas.some((c) => c.nivel === 'alta')) {
    const c = cargas.find((x) => x.nivel === 'alta')!
    return `Carga alta: cuidando de documentação de ${c.eventoNome} (${formatDateBR(c.janelaInicio)}–${formatDateBR(c.janelaFim)})`
  }
  if (cargas.length) return `Carga moderada: ${cargas[0].eventoNome}`
  const noDia = eventosNoDia(pessoaId, data, eventos)
  if (!noDia.length) return 'Disponível — carga leve'
  return `${noDia.length} evento(s) no dia`
}
