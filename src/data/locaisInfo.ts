import { assetUrl } from '../lib/assets'
import { localPorNome } from './catalogs'
import type { FichaLocal, Local } from '../types'

export interface InfoLocal {
  descricao: string
  recursos: string
  foto: string
}

const INFOS: Record<string, InfoLocal> = {
  'Anfiteatro Padre Werner': {
    descricao: 'Anfiteatro principal de São Leopoldo, com 706 lugares, palco amplo e cabine técnica. Indicado para formaturas, aulas magnas e espetáculos.',
    recursos: 'Palco · som e luz cênica · projeção · camarins · acessibilidade',
    foto: 'locais/anfiteatro-padre-werner.svg',
  },
  'Auditório Biblioteca': {
    descricao: 'Auditório da Biblioteca em SL, cerca de 120 lugares, com plateia em aclive e apoio de projeção para palestras e defesas.',
    recursos: 'Projeção · som ambiente · microfones · climatização',
    foto: 'locais/auditorio-biblioteca.svg',
  },
  'Auditório Maurício Berni': {
    descricao: 'Auditório institucional para encontros de gestão e eventos de médio porte, com mesa diretiva e apoio audiovisual.',
    recursos: 'Mesa diretiva · projeção · som · videoconferência',
    foto: 'locais/auditorio-mauricio-berni.svg',
  },
  'Auditório Unitec': {
    descricao: 'Auditório do Unitec para semanas acadêmicas e atividades de inovação, com layout flexível.',
    recursos: 'Projeção · som · mesas de apoio · rede',
    foto: 'locais/auditorio-unitec.svg',
  },
  'Sala CONSUN': {
    descricao: 'Sala de reuniões do Consun, até 40 pessoas, mesa em U e apoio para reuniões híbridas.',
    recursos: 'Mesa em U · videoconferência · projeção · climatização',
    foto: 'locais/sala-consun.svg',
  },
  'Teatro Unisinos': {
    descricao: 'Teatro do campus Porto Alegre, cerca de 400 lugares, palco italiano, urdimento e cabine. Uso em formaturas, teatro e grandes eventos.',
    recursos: 'Palco italiano · som e luz · camarins · projeção · fosso',
    foto: 'locais/teatro-unisinos.svg',
  },
  ELFV: {
    descricao: 'Espaço Luís Fernando Veríssimo, sala multiuso em POA para exposições, mesas e eventos de até 50 pessoas.',
    recursos: 'Layout livre · projeção · som portátil · iluminação de exposição',
    foto: 'locais/elfv.svg',
  },
  'Espaço Luis Fernando Veríssimo': {
    descricao: 'Espaço Luís Fernando Veríssimo em Porto Alegre, com divisórias e uso para mostras, mesas e atividades culturais.',
    recursos: 'Divisórias · projeção · som · mobiliário modular',
    foto: 'locais/elfv.svg',
  },
  'Auditório Papa Francisco': {
    descricao: 'Auditório Papa Francisco em SL, cerca de 290 lugares, para palestras e eventos acadêmicos.',
    recursos: 'Projeção · som · palco baixo · acessibilidade',
    foto: 'locais/auditorio-papa-francisco.svg',
  },
}

const PLACEHOLDERS = new Set(['A definir', 'Online/YouTube'])

export function locaisParaEquipe(lista: Local[]): Local[] {
  return lista
    .filter((local) => local.ativo && local.campus !== 'Online' && !local.ignoraConflito && !PLACEHOLDERS.has(local.nome))
    .slice()
    .sort((a, b) => {
      const principalA = INFOS[a.nome] ? 0 : 1
      const principalB = INFOS[b.nome] ? 0 : 1
      if (principalA !== principalB) return principalA - principalB
      if (b.capacidade !== a.capacidade) return b.capacidade - a.capacidade
      return a.nome.localeCompare(b.nome, 'pt-BR')
    })
}

export function infoDoLocal(local: Pick<Local, 'nome' | 'campus' | 'capacidade' | 'descricao' | 'recursos' | 'fotoUrl'>): InfoLocal & { fotoUrl: string } {
  const base = INFOS[local.nome]
  const foto = local.fotoUrl || (base ? assetUrl(base.foto) : assetUrl('locais/espaco-generico.svg'))
  return {
    descricao: local.descricao || base?.descricao || `${local.nome} · campus ${local.campus} · capacidade ${local.capacidade || 'a confirmar'}. Espaço de eventos da Unisinos com apoio da equipe técnica.`,
    recursos: local.recursos || base?.recursos || 'Consulte a equipe técnica para rider, mobiliário e disponibilidade.',
    foto: base?.foto ?? 'locais/espaco-generico.svg',
    fotoUrl: foto,
  }
}

export function localPorValorFormulario(valor: string, campusLabel: string): Local | undefined {
  const mapa: Record<string, string> = {
    'anfiteatro-padre-werner': 'Anfiteatro Padre Werner',
    'auditorio-biblioteca': 'Auditório Biblioteca',
    'auditorio-papa-francisco': 'Auditório Papa Francisco',
    'claraboia-biblioteca': 'Claraboia da Biblioteca',
    'andar-b-saguao': 'Saguão da Biblioteca',
    'auditorios-8-andar': 'TEDU 803',
    'espaco-verissimo': 'Espaço Luis Fernando Veríssimo',
    'teatro-unisinos': 'Teatro Unisinos',
  }
  const nome = mapa[valor]
  if (!nome) return undefined
  const campus = campusLabel === 'Porto Alegre' ? 'POA' : 'SL'
  return localPorNome(nome) ?? { id: valor, nome, campus, capacidade: 0, ativo: true, ignoraConflito: false }
}

export function fichaLocalPadrao(local: Local): FichaLocal {
  const info = infoDoLocal(local)
  return {
    localId: local.id,
    fotoUrl: local.fotoUrl,
    descricao: info.descricao,
    rider: `Rider padrão de ${local.nome}: ${info.recursos}.`,
    estoque: [
      { id: `${local.id}-mic`, nome: 'Microfone sem fio', quantidade: 2, tipo: 'fixo' },
      { id: `${local.id}-proj`, nome: 'Projetor', quantidade: 1, tipo: 'fixo' },
      { id: `${local.id}-fita`, nome: 'Fita crepe', quantidade: 4, tipo: 'insumo' },
      { id: `${local.id}-pilha`, nome: 'Pilhas AA', quantidade: 12, tipo: 'insumo' },
      { id: `${local.id}-cabo`, nome: 'Cabo XLR', quantidade: 6, tipo: 'insumo' },
    ],
    manutencao: [
      { id: `${local.id}-prev`, titulo: 'Preventiva de som e projeção', tipo: 'preventiva', status: 'Programada', data: '2027-08-10' },
    ],
    mobiliario: [
      { id: `${local.id}-lay`, nome: 'Layout padrão', mesas: local.capacidade > 80 ? 0 : 8, cadeiras: local.capacidade || 40, onet: 'Palco baixo se houver cerimônia', observacao: 'Montagem a partir das 08h quando houver mudança.' },
    ],
    relatorios: [
      { id: `${local.id}-uso`, data: '2027-08-18', tipo: 'uso', texto: `Uso regular de ${local.nome} na agenda 2027.` },
    ],
  }
}
