import { N_LEN, type NutrientVector } from '../data/nutrients'

export interface Food {
  /** Code Ciqual (ou "off-…" / "custom-…" pour les autres sources). */
  id: string
  name: string
  group: string
  /** Valeurs pour 100 g, null → 0. */
  per100: NutrientVector
  searchKey: string
}

interface RawFoods {
  keys: string[]
  groups: [string, string][]
  foods: { c: number; n: string; g: number; v: (number | null)[] }[]
}

export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ')

let cache: Promise<Map<string, Food>> | null = null

/** Charge la table Ciqual à la demande (≈ 670 Ko, mise en cache par le service worker). */
export function loadFoods(): Promise<Map<string, Food>> {
  if (!cache) {
    cache = import('../data/foods.json').then(mod => {
      const raw = (mod.default ?? mod) as unknown as RawFoods
      const map = new Map<string, Food>()
      for (const f of raw.foods) {
        const per100 = new Array<number>(N_LEN)
        for (let i = 0; i < N_LEN; i++) per100[i] = f.v[i] ?? 0
        const id = String(f.c)
        map.set(id, {
          id,
          name: f.n,
          group: raw.groups[f.g]?.[0] ?? '',
          per100,
          searchKey: normalize(f.n),
        })
      }
      return map
    })
    cache.catch(() => { cache = null })
  }
  return cache
}

/** Recherche par mots (accents ignorés), les noms les plus courts d'abord. */
export function searchFoods(all: Map<string, Food>, query: string, limit = 40): Food[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean)
  if (!tokens.length) return []
  const scored: { f: Food; s: number }[] = []
  for (const f of all.values()) {
    let ok = true
    for (const t of tokens) if (!f.searchKey.includes(t)) { ok = false; break }
    if (!ok) continue
    let s = f.name.length
    if (f.searchKey.startsWith(tokens[0])) s -= 40
    if (/\bcru(e|s)?\b|\bcuit(e|s)?\b|bouilli/.test(f.searchKey)) s -= 5
    if (/prepackaged|préemballé|appertis/.test(f.searchKey)) s += 10
    scored.push({ f, s })
  }
  scored.sort((a, b) => a.s - b.s)
  return scored.slice(0, limit).map(x => x.f)
}

// ── Open Food Facts (optionnel, en ligne) ─────────────────────────────────

export interface OffResult {
  id: string
  name: string
  brand: string
  per100: NutrientVector
}

/** Mappe un produit Open Food Facts vers notre vecteur de nutriments (valeurs pour 100 g). */
function offToVector(n: Record<string, number | string | undefined>): NutrientVector {
  const g = (k: string) => {
    const v = Number(n[`${k}_100g`])
    return isFinite(v) ? v : 0
  }
  // OFF exprime vitamines/minéraux en g/100 g.
  const mg = (k: string) => g(k) * 1000
  const ug = (k: string) => g(k) * 1_000_000
  const v = new Array<number>(N_LEN).fill(0)
  v[0] = Number(n['energy-kcal_100g']) || g('energy') / 4.184
  v[1] = g('proteins')
  v[2] = g('carbohydrates')
  v[3] = g('fat')
  v[4] = g('sugars')
  v[5] = g('fiber')
  v[6] = g('saturated-fat')
  v[7] = g('monounsaturated-fat')
  v[8] = g('polyunsaturated-fat')
  v[9] = g('omega-3-fat')
  v[10] = mg('cholesterol')
  v[11] = mg('sodium') || mg('salt') / 2.5
  v[12] = mg('calcium')
  v[13] = mg('iron')
  v[14] = mg('magnesium')
  v[15] = mg('phosphorus')
  v[16] = mg('potassium')
  v[17] = ug('selenium')
  v[18] = mg('zinc')
  v[19] = mg('copper')
  v[20] = ug('iodine')
  v[21] = mg('manganese')
  v[22] = ug('vitamin-a')
  v[23] = ug('vitamin-d')
  v[24] = mg('vitamin-e')
  v[25] = ug('vitamin-k')
  v[26] = mg('vitamin-c')
  v[27] = mg('vitamin-b1')
  v[28] = mg('vitamin-b2')
  v[29] = mg('vitamin-pp')
  v[30] = mg('pantothenic-acid')
  v[31] = mg('vitamin-b6')
  v[32] = ug('vitamin-b9')
  v[33] = ug('vitamin-b12')
  return v
}

/** Recherche en ligne (Open Food Facts). Lève une erreur si le service est indisponible. */
export async function searchOpenFoodFacts(query: string, signal?: AbortSignal): Promise<OffResult[]> {
  const url =
    'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20' +
    '&fields=code,product_name,brands,nutriments&search_terms=' +
    encodeURIComponent(query)
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Open Food Facts indisponible (${res.status})`)
  const data = await res.json()
  const out: OffResult[] = []
  for (const p of data.products ?? []) {
    if (!p.product_name || !p.nutriments) continue
    const per100 = offToVector(p.nutriments)
    if (!per100[0] && !per100[1] && !per100[2] && !per100[3]) continue
    out.push({ id: `off-${p.code}`, name: p.product_name, brand: (p.brands ?? '').split(',')[0], per100 })
  }
  return out
}
