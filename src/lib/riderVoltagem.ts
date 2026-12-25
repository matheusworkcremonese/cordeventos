import { CATEGORIAS_RIDER, VOLTAGENS_RIDER, type CategoriaRider, type ItemRiderLocal, type VoltagemRider } from '../types'

export function normalizarCategoriaRider(categoria: string): CategoriaRider {
  if (categoria === 'Palco e Energia (220V)') return 'Palco e Energia'
  if ((CATEGORIAS_RIDER as readonly string[]).includes(categoria)) return categoria as CategoriaRider
  return CATEGORIAS_RIDER[0]
}

export function voltagemPadrao(categoria: string, equipamento: string): VoltagemRider {
  const nome = equipamento.toLowerCase()
  if (nome.includes('110')) return '110V'
  if (nome.includes('bivolt')) return 'Bivolt'
  if (nome.includes('220') || nome.includes('ponto')) return '220V'
  if (normalizarCategoriaRider(categoria) === 'Palco e Energia' && !nome.includes('palco')) return '220V'
  return 'N/A'
}

export function normalizarItemRider(item: ItemRiderLocal): ItemRiderLocal {
  const categoria = normalizarCategoriaRider(item.categoria)
  const voltagem = item.voltagem && (VOLTAGENS_RIDER as readonly string[]).includes(item.voltagem)
    ? item.voltagem
    : voltagemPadrao(categoria, item.equipamento)
  return { ...item, categoria, voltagem }
}
