import { assetUrl } from '../lib/assets'
import { localPorNome } from './catalogs'
import { voltagemPadrao } from '../lib/riderVoltagem'
import type { CategoriaRider, FichaLocal, ItemRiderLocal, Local, VoltagemRider } from '../types'
import { CATEGORIAS_RIDER } from '../types'

export function localComFicha(local: Local, fichas: FichaLocal[] | undefined): Local {
  const ficha = fichas?.find((item) => item.localId === local.id)
  if (!ficha) return local
  return {
    ...local,
    fotoUrl: ficha.fotoUrl || local.fotoUrl,
    descricao: ficha.descricao || local.descricao,
  }
}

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

function itemRider(
  localId: string,
  indice: number,
  categoria: CategoriaRider,
  equipamento: string,
  quantidade: number,
  especificacao: string,
  observacao = '',
  voltagem?: VoltagemRider,
): ItemRiderLocal {
  return {
    id: `${localId}-rider-${indice}`,
    categoria,
    equipamento,
    quantidade,
    especificacao,
    observacao,
    voltagem: voltagem ?? voltagemPadrao(categoria, equipamento),
  }
}

export function riderExemplo(local: Local): ItemRiderLocal[] {
  const id = local.id
  if (local.nome === 'Anfiteatro Padre Werner') {
    return [
      itemRider(id, 1, CATEGORIAS_RIDER[0], 'Sistema PA line array', 1, 'L/R + subwoofers', 'Cabine técnica'),
      itemRider(id, 2, CATEGORIAS_RIDER[0], 'Mesa digital', 1, '32 canais', 'Operação na cabine'),
      itemRider(id, 3, CATEGORIAS_RIDER[0], 'Microfone sem fio', 6, 'Bastão UHF', 'Pilhas reservas na cabine'),
      itemRider(id, 4, CATEGORIAS_RIDER[0], 'Microfone headset', 2, 'Auricular', 'Cerimonial e mestre de cerimônias'),
      itemRider(id, 5, CATEGORIAS_RIDER[1], 'Refletores de palco', 12, 'LED 200 W', 'Varas frontais e contra'),
      itemRider(id, 6, CATEGORIAS_RIDER[1], 'Mesa de luz', 1, '24 canais', ''),
      itemRider(id, 7, CATEGORIAS_RIDER[2], 'Projetor', 1, '8.000 lumens', 'Tela de fundo de palco'),
      itemRider(id, 8, CATEGORIAS_RIDER[2], 'Tela de projeção', 1, 'Motorizada 16:9', ''),
      itemRider(id, 9, CATEGORIAS_RIDER[3], 'Palco', 1, 'Amplo com coxias', 'Acesso por rampa'),
      itemRider(id, 10, CATEGORIAS_RIDER[3], 'Pontos 220V', 8, '20 A', 'Palco e cabine'),
      itemRider(id, 11, CATEGORIAS_RIDER[4], 'Ponto de rede cabeada', 2, '1 Gbps', 'Cabine e palco'),
      itemRider(id, 12, CATEGORIAS_RIDER[4], 'Kit streaming', 1, 'Câmera + encoder', 'Sob demanda da equipe'),
      itemRider(id, 13, CATEGORIAS_RIDER[5], 'Cabo XLR', 12, '10 m', 'Reserva técnica'),
      itemRider(id, 14, CATEGORIAS_RIDER[5], 'Pedestal de microfone', 6, 'Girafa', ''),
    ]
  }
  if (local.nome === 'Teatro Unisinos') {
    return [
      itemRider(id, 1, CATEGORIAS_RIDER[0], 'PA do teatro', 1, 'Line array + delay', 'Foyer com som ambiente'),
      itemRider(id, 2, CATEGORIAS_RIDER[0], 'Mesa digital', 1, '48 canais', 'Cabine'),
      itemRider(id, 3, CATEGORIAS_RIDER[0], 'Microfone sem fio', 8, 'Bastão e headset', ''),
      itemRider(id, 4, CATEGORIAS_RIDER[1], 'Varas de luz cênica', 4, 'LED e elipsoidais', 'Urdimento'),
      itemRider(id, 5, CATEGORIAS_RIDER[1], 'Mesa de luz', 1, '48 canais', ''),
      itemRider(id, 6, CATEGORIAS_RIDER[2], 'Projetor', 1, '10.000 lumens', 'Ciclorama'),
      itemRider(id, 7, CATEGORIAS_RIDER[3], 'Palco italiano', 1, 'Com fosso e urdimento', 'Camarins no subsolo'),
      itemRider(id, 8, CATEGORIAS_RIDER[3], 'Pontos 220V', 10, '20 A e 32 A', 'Palco'),
      itemRider(id, 9, CATEGORIAS_RIDER[4], 'Rede e streaming', 1, 'Encoder dedicado', 'Cabine'),
      itemRider(id, 10, CATEGORIAS_RIDER[5], 'Cabos XLR e energia', 20, 'Diversos comprimentos', 'Kit de palco'),
    ]
  }
  if (local.nome === 'Auditório Biblioteca') {
    return [
      itemRider(id, 1, CATEGORIAS_RIDER[0], 'Som ambiente', 1, 'Caixas ativas', 'Plateia em aclive'),
      itemRider(id, 2, CATEGORIAS_RIDER[0], 'Microfone sem fio', 2, 'Bastão', ''),
      itemRider(id, 3, CATEGORIAS_RIDER[0], 'Microfone gooseneck', 1, 'Mesa de fala', ''),
      itemRider(id, 4, CATEGORIAS_RIDER[1], 'Luz de plateia', 1, 'Dimerizável', ''),
      itemRider(id, 5, CATEGORIAS_RIDER[2], 'Projetor', 1, '5.000 lumens', 'HDMI na mesa'),
      itemRider(id, 6, CATEGORIAS_RIDER[2], 'Tela', 1, 'Retrátil', ''),
      itemRider(id, 7, CATEGORIAS_RIDER[3], 'Ponto 220V', 4, '10 A', 'Mesa e cabine'),
      itemRider(id, 8, CATEGORIAS_RIDER[4], 'Rede cabeada', 1, 'Auditório', ''),
      itemRider(id, 9, CATEGORIAS_RIDER[5], 'Cabo HDMI', 2, '10 m', ''),
    ]
  }
  if (local.nome.startsWith('TEDU 80') || local.nome.includes('TEDU 803')) {
    return [
      itemRider(id, 1, CATEGORIAS_RIDER[0], 'Caixa ativa', 2, 'Auditório do 8º andar', 'Uso em palestra'),
      itemRider(id, 2, CATEGORIAS_RIDER[0], 'Microfone sem fio', 2, 'Bastão', ''),
      itemRider(id, 3, CATEGORIAS_RIDER[1], 'Luz de sala', 1, 'LED', 'Sem vara cênica'),
      itemRider(id, 4, CATEGORIAS_RIDER[2], 'Projetor', 1, '4.500 lumens', 'Tela fixa'),
      itemRider(id, 5, CATEGORIAS_RIDER[2], 'Tela', 1, 'Fixa 16:9', ''),
      itemRider(id, 6, CATEGORIAS_RIDER[3], 'Ponto 220V', 4, '10 A', 'Mesa de apoio'),
      itemRider(id, 7, CATEGORIAS_RIDER[4], 'Wi-Fi e rede', 1, 'Campus POA', 'Streaming sob demanda'),
      itemRider(id, 8, CATEGORIAS_RIDER[5], 'Cabo HDMI', 2, '5 m e 10 m', ''),
    ]
  }
  const info = infoDoLocal(local)
  return [
    itemRider(id, 1, CATEGORIAS_RIDER[0], 'Microfone sem fio', 2, 'Bastão', info.recursos),
    itemRider(id, 2, CATEGORIAS_RIDER[1], 'Iluminação do espaço', 1, 'Luz geral', ''),
    itemRider(id, 3, CATEGORIAS_RIDER[2], 'Projetor', 1, 'A confirmar', ''),
    itemRider(id, 4, CATEGORIAS_RIDER[3], 'Ponto 220V', 2, '10 A', ''),
    itemRider(id, 5, CATEGORIAS_RIDER[4], 'Rede', 1, 'Campus', ''),
    itemRider(id, 6, CATEGORIAS_RIDER[5], 'Cabos de apoio', 4, 'HDMI e XLR', ''),
  ]
}

export function fichaLocalPadrao(local: Local): FichaLocal {
  const info = infoDoLocal(local)
  const riderItens = riderExemplo(local)
  return {
    localId: local.id,
    fotoUrl: local.fotoUrl,
    descricao: info.descricao,
    rider: riderItens.map((item) => `${item.categoria}: ${item.equipamento} ×${item.quantidade}`).join(' · '),
    riderItens,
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
