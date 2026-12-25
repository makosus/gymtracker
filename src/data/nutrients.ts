// Définition des 34 nutriments suivis. L'ordre DOIT correspondre à `keys` dans foods.json.

export const NUTRIENT_KEYS = [
  'kcal', 'protein', 'carbs', 'fat', 'sugar', 'fiber', 'satFat', 'monoFat', 'polyFat', 'omega3',
  'cholesterol', 'sodium', 'calcium', 'iron', 'magnesium', 'phosphorus', 'potassium', 'selenium',
  'zinc', 'copper', 'iodine', 'manganese', 'vitA', 'vitD', 'vitE', 'vitK', 'vitC', 'b1', 'b2',
  'b3', 'b5', 'b6', 'b9', 'b12',
] as const

export type NutrientKey = (typeof NUTRIENT_KEYS)[number]
export type NutrientVector = number[] // longueur 34, même ordre que NUTRIENT_KEYS

export const N_LEN = NUTRIENT_KEYS.length

export const IDX = Object.fromEntries(NUTRIENT_KEYS.map((k, i) => [k, i])) as Record<NutrientKey, number>

export interface NutrientDef {
  key: NutrientKey
  label: string
  unit: string
  /** Repère journalier adulte (ANSES / VNR européens), indicatif. */
  target?: number
  /** true = plafond à ne pas dépasser plutôt qu'objectif à atteindre. */
  limit?: boolean
  decimals: number
}

export const MACRO_DETAILS: NutrientDef[] = [
  { key: 'fiber', label: 'Fibres', unit: 'g', target: 30, decimals: 1 },
  { key: 'sugar', label: 'Sucres', unit: 'g', target: 90, limit: true, decimals: 1 },
  { key: 'satFat', label: 'Graisses saturées', unit: 'g', target: 22, limit: true, decimals: 1 },
  { key: 'monoFat', label: 'Graisses mono-insaturées', unit: 'g', decimals: 1 },
  { key: 'polyFat', label: 'Graisses poly-insaturées', unit: 'g', decimals: 1 },
  { key: 'omega3', label: 'Oméga-3', unit: 'g', target: 2, decimals: 2 },
  { key: 'cholesterol', label: 'Cholestérol', unit: 'mg', target: 300, limit: true, decimals: 0 },
]

export const MINERALS: NutrientDef[] = [
  { key: 'sodium', label: 'Sodium', unit: 'mg', target: 2300, limit: true, decimals: 0 },
  { key: 'potassium', label: 'Potassium', unit: 'mg', target: 3500, decimals: 0 },
  { key: 'calcium', label: 'Calcium', unit: 'mg', target: 950, decimals: 0 },
  { key: 'magnesium', label: 'Magnésium', unit: 'mg', target: 375, decimals: 0 },
  { key: 'phosphorus', label: 'Phosphore', unit: 'mg', target: 700, decimals: 0 },
  { key: 'iron', label: 'Fer', unit: 'mg', target: 11, decimals: 1 },
  { key: 'zinc', label: 'Zinc', unit: 'mg', target: 10, decimals: 1 },
  { key: 'selenium', label: 'Sélénium', unit: 'µg', target: 70, decimals: 0 },
  { key: 'iodine', label: 'Iode', unit: 'µg', target: 150, decimals: 0 },
  { key: 'copper', label: 'Cuivre', unit: 'mg', target: 1, decimals: 2 },
  { key: 'manganese', label: 'Manganèse', unit: 'mg', target: 3, decimals: 2 },
]

export const VITAMINS: NutrientDef[] = [
  { key: 'vitA', label: 'Vitamine A', unit: 'µg', target: 800, decimals: 0 },
  { key: 'vitD', label: 'Vitamine D', unit: 'µg', target: 15, decimals: 1 },
  { key: 'vitE', label: 'Vitamine E', unit: 'mg', target: 12, decimals: 1 },
  { key: 'vitK', label: 'Vitamine K', unit: 'µg', target: 75, decimals: 0 },
  { key: 'vitC', label: 'Vitamine C', unit: 'mg', target: 110, decimals: 0 },
  { key: 'b1', label: 'B1 · Thiamine', unit: 'mg', target: 1.1, decimals: 2 },
  { key: 'b2', label: 'B2 · Riboflavine', unit: 'mg', target: 1.4, decimals: 2 },
  { key: 'b3', label: 'B3 · Niacine', unit: 'mg', target: 16, decimals: 1 },
  { key: 'b5', label: 'B5 · Ac. pantothénique', unit: 'mg', target: 5, decimals: 2 },
  { key: 'b6', label: 'B6', unit: 'mg', target: 1.4, decimals: 2 },
  { key: 'b9', label: 'B9 · Folates', unit: 'µg', target: 330, decimals: 0 },
  { key: 'b12', label: 'B12', unit: 'µg', target: 4, decimals: 1 },
]

export const ALL_DEFS: NutrientDef[] = [...MACRO_DETAILS, ...MINERALS, ...VITAMINS]

export const zeroVector = (): NutrientVector => new Array(N_LEN).fill(0)

export function addVectors(a: NutrientVector, b: NutrientVector, factor = 1): NutrientVector {
  const out = a.slice()
  for (let i = 0; i < N_LEN; i++) out[i] += (b[i] ?? 0) * factor
  return out
}

export function scaleVector(v: NutrientVector, factor: number): NutrientVector {
  return v.map(x => x * factor)
}

export function fmt(value: number, decimals = 0): string {
  if (!isFinite(value)) return '0'
  const s = value.toFixed(decimals)
  return decimals > 0 ? s.replace('.', ',').replace(/,?0+$/, m => (m.startsWith(',') ? '' : m)) : s
}
