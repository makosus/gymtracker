import { useEffect, useState } from 'react'
import { INGREDIENTS, INGREDIENT_MAP, shortName, type Ingredient } from '../data/ingredients'
import { RECIPES, type Recipe, type RecipeIngredient } from '../data/recipes'
import { IDX, addVectors, scaleVector, zeroVector, type NutrientVector } from '../data/nutrients'
import { loadFoods, type Food } from './foodDb'

// ── Table d'aliments ──────────────────────────────────────────────────────

export function useFoods(): { foods: Map<string, Food> | null; error: boolean } {
  const [foods, setFoods] = useState<Map<string, Food> | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    loadFoods().then(f => alive && setFoods(f)).catch(() => alive && setError(true))
    return () => { alive = false }
  }, [])
  return { foods, error }
}

// ── Nutrition d'une recette ───────────────────────────────────────────────

export interface RecipeNutrition {
  perServing: NutrientVector
  gramsPerServing: number
}

/** Somme des ingrédients (facultatifs inclus), ramenée à une portion. */
export function computeRecipe(recipe: Recipe, foods: Map<string, Food>): RecipeNutrition {
  let total = zeroVector()
  let grams = 0
  for (const it of recipe.ingredients) {
    const food = foods.get(INGREDIENT_MAP.get(it.id)?.ciqual ?? '')
    if (!food) continue
    total = addVectors(total, food.per100, it.g / 100)
    grams += it.g
  }
  return { perServing: scaleVector(total, 1 / recipe.servings), gramsPerServing: grams / recipe.servings }
}

// ── Correspondance avec le frigo ──────────────────────────────────────────

export interface Match {
  /** Ingrédients obligatoires, hors placard de base, que tu n'as pas. */
  missing: Ingredient[]
  have: number
  required: number
}

/** Ce que le frigo contient pour cet ingrédient : lui-même, ou un équivalent. */
export function findInPantry(id: string, pantry: Set<string>): Ingredient | null {
  const ing = INGREDIENT_MAP.get(id)
  if (!ing) return null
  if (ing.staple || pantry.has(id)) return ing
  if (!ing.sub) return null
  return INGREDIENTS.find(i => i.sub === ing.sub && pantry.has(i.id)) ?? null
}

export function matchRecipe(recipe: Recipe, pantry: Set<string>): Match {
  const missing: Ingredient[] = []
  let have = 0
  let required = 0
  for (const it of recipe.ingredients) {
    const ing = INGREDIENT_MAP.get(it.id)
    if (!ing || it.optional || ing.staple) continue
    required++
    if (findInPantry(it.id, pantry)) have++
    else missing.push(ing)
  }
  return { missing, have, required }
}

// ── Étiquettes (déduites des ingrédients, jamais saisies à la main) ───────

export type RecipeTag = 'Végétarien' | 'Vegan' | 'Sans gluten' | 'Sans lactose' | 'Riche en protéines' | 'Riche en fibres' | 'Rapide'

export const FILTER_TAGS: RecipeTag[] = ['Riche en protéines', 'Rapide', 'Végétarien', 'Vegan', 'Sans gluten', 'Sans lactose', 'Riche en fibres']

export function recipeTags(recipe: Recipe, perServing?: NutrientVector): RecipeTag[] {
  const flags = new Set(recipe.ingredients.flatMap(i => INGREDIENT_MAP.get(i.id)?.flags ?? []))
  const tags: RecipeTag[] = []
  if (perServing && perServing[IDX.protein] >= 25) tags.push('Riche en protéines')
  if (recipe.minutes <= 20) tags.push('Rapide')
  const veggie = !flags.has('meat') && !flags.has('fish')
  // Le parmesan et l'emmental peuvent contenir de la présure animale : « végétarien » au sens courant.
  if (veggie && !flags.has('egg') && !flags.has('dairy') && !flags.has('honey')) tags.push('Vegan')
  else if (veggie) tags.push('Végétarien')
  if (!flags.has('gluten')) tags.push('Sans gluten')
  if (!flags.has('dairy')) tags.push('Sans lactose')
  if (perServing && perServing[IDX.fiber] >= 8) tags.push('Riche en fibres')
  return tags
}

export const hasTag = (tags: RecipeTag[], t: RecipeTag) =>
  tags.includes(t) || (t === 'Végétarien' && tags.includes('Vegan'))

// ── Affichage des quantités ───────────────────────────────────────────────

const FRACTIONS: Record<string, string> = { '0.5': '½', '1.5': '1 ½', '2.5': '2 ½' }

export function formatQty(it: RecipeIngredient, factor = 1): string {
  const ing = INGREDIENT_MAP.get(it.id)
  const g = it.g * factor
  const grams = g < 1 ? '1 pincée' : g < 10 ? `${Math.round(g)} g` : `${Math.round(g / 5) * 5} g`
  if (!ing?.unit) return grams
  const n = Math.round((g / ing.unit.g) * 2) / 2
  if (n < 0.5) return grams
  return `${FRACTIONS[String(n)] ?? String(n).replace('.', ',')} ${n >= 2 ? ing.unit.many : ing.unit.one} (${grams})`
}

// ── Générateur d'idées à partir du frigo ──────────────────────────────────
// L'identifiant contient le modèle et les ingrédients : une idée mise en favori se reconstruit seule.

type Template = 'bol' | 'omelette' | 'salade' | 'wok' | 'soupe' | 'four' | 'matin'

const has = (i: Ingredient, role: NonNullable<Ingredient['roles']>[number]) => i.roles?.includes(role) ?? false
/** Noms courants pour les titres et les phrases. */
const PLAIN: Record<string, string> = {
  poulet: 'poulet', dinde: 'dinde', riz: 'riz', saumon: 'saumon', porc: 'filet mignon', 'boeuf-hache': 'bœuf haché',
  tofu: 'tofu', poivron: 'poivron', champignons: 'champignons', potiron: 'potiron', betterave: 'betterave', asperges: 'asperges',
  yaourt: 'yaourt', 'fromage-blanc': 'fromage blanc', lait: 'lait', emmental: 'emmental', chevre: 'chèvre',
}
export const plainName = (i: Ingredient) => PLAIN[i.id] ?? shortName(i).charAt(0).toLowerCase() + shortName(i).slice(1)
const lower = plainName

function build(template: Template, ids: string[]): Recipe | null {
  const ings = ids.map(id => INGREDIENT_MAP.get(id))
  if (ings.some(i => !i)) return null
  const L = ings as Ingredient[]
  const items: RecipeIngredient[] = L.map(i => ({ id: i.id, g: i.pg ?? 100 }))
  const add = (id: string, g: number) => { if (!ids.includes(id)) items.push({ id, g }) }
  const names = L.map(lower)
  const veg = L.filter(i => i.cat === 'veg').map(lower).join(' et ')
  const base = { id: `gen:${template}:${ids.join(',')}`, servings: 1, ingredients: items, generated: true }
  const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

  switch (template) {
    case 'bol':
      add('huile-olive', 8); add('vinaigre', 5)
      return { ...base, name: `Bol ${names.join(', ')}`, emoji: '🍲', kind: 'main', minutes: 25, steps: [
        `Fais cuire : ${names[1]}.`,
        `Prépare ${names[0]} : à la poêle avec la moitié de l’huile, bien cuit à cœur (réchauffe simplement si c’est déjà cuit).`,
        `Poêle ou sers cru, selon le légume : ${veg}.`,
        'Dresse le tout et assaisonne avec le reste d’huile, le vinaigre et du poivre.',
      ] }
    case 'omelette':
      items[0].g = 165
      for (const it of items.slice(1)) if (INGREDIENT_MAP.get(it.id)?.cat === 'veg') it.g = 80
      add('huile-olive', 5)
      return { ...base, name: `Omelette ${names.slice(1).join(', ')}`, emoji: '🍳', kind: 'main', minutes: 12, steps: [
        `Fais revenir 5 min dans l’huile : ${veg}.`,
        'Verse les 3 œufs battus avec du poivre.',
        'Ajoute le reste, cuis 3 min à feu moyen et plie en deux.',
      ] }
    case 'salade':
      add('huile-olive', 10); add('moutarde', 5); add('vinaigre', 8)
      return { ...base, name: `Salade ${names.join(', ')}`, emoji: '🥗', kind: 'salad', minutes: 15, steps: [
        `Fais cuire ${names[0]} si besoin, puis laisse tiédir.`,
        `Lave et coupe : ${veg}.`,
        'Prépare la vinaigrette avec l’huile, le vinaigre et la moutarde, puis mélange.',
      ] }
    case 'wok':
      add('huile-colza', 8); add('sauce-soja', 15)
      return { ...base, name: `Wok ${names.join(', ')}`, emoji: '🥢', kind: 'main', minutes: 20, steps: [
        `Saisis ${names[0]} en morceaux à feu vif dans l’huile, jusqu’à cuisson complète, puis réserve.`,
        `Fais sauter 6 min : ${veg}.`,
        'Remets tout dans la poêle avec la sauce soja et mélange 1 min.',
        ...(L.some(i => has(i, 'grain')) ? [`Sers avec ${lower(L.find(i => has(i, 'grain'))!)}, cuit à part.`] : []),
      ] }
    case 'soupe':
      for (const it of items) it.g = 300
      add('huile-olive', 10)
      return { ...base, servings: 2, name: `Soupe ${names.join(', ')}`, emoji: '🍲', kind: 'soup', minutes: 30, steps: [
        `Coupe en dés : ${names.join(', ')}.`,
        'Fais-les revenir 5 min dans l’huile, puis couvre d’eau.',
        'Cuis 20 min, mixe et poivre.',
      ] }
    case 'four':
      add('huile-olive', 12); add('paprika', 2)
      return { ...base, name: title(`${names[0]} au four, ${names.slice(1).join(' et ')}`), emoji: '🔥', kind: 'main', minutes: 40, steps: [
        'Préchauffe le four à 200 °C.',
        `Coupe ${names.slice(1).join(' et ')} en morceaux, enrobe d’huile et de paprika, puis enfourne 20 min.`,
        `Ajoute ${names[0]} et poursuis 15 à 20 min, jusqu’à cuisson complète.`,
      ] }
    case 'matin':
      add('cannelle', 1)
      return { ...base, name: `Bol d’avoine, ${names.slice(1).join(', ')}`, emoji: '🥣', kind: 'breakfast', minutes: 8, steps: [
        `Mélange les flocons avec : ${names[1]}. Chauffe 5 min si tu aimes ça tiède.`,
        `Ajoute ${names.slice(2).join(' et ')} et la cannelle.`,
      ] }
  }
}

/** Reconstruit une idée générée, ou trouve la recette du livre. */
export function recipeById(id: string): Recipe | null {
  if (!id.startsWith('gen:')) return RECIPES.find(x => x.id === id) ?? null
  const [, template, list] = id.split(':')
  return build(template as Template, list.split(','))
}

/**
 * Compose des idées avec les ingrédients du frigo. `seed` fait tourner les combinaisons
 * (bouton « D'autres idées ») sans jamais proposer un ingrédient que tu n'as pas.
 */
export function generateIdeas(pantry: Set<string>, seed = 0, max = 5): Recipe[] {
  const P = INGREDIENTS.filter(i => pantry.has(i.id))
  const pick = (list: Ingredient[], k: number) => (list.length ? list[(((seed + k) % list.length) + list.length) % list.length] : undefined)
  const prot = P.filter(i => has(i, 'protein'))
  // Les lardons ne servent pas de base : trop gras et salés pour une idée « healthy ».
  const main = prot.filter(i => i.cat === 'protein' && i.id !== 'lardons')
  const mains = main.length ? main : prot
  const cookable = main.filter(i => !['oeuf', 'jambon', 'thon', 'sardines'].includes(i.id))
  const veg = P.filter(i => has(i, 'veg'))
  const solid = veg.filter(i => !has(i, 'leaf') && !['concombre', 'radis', 'mais'].includes(i.id))
  const roast = solid.filter(i => !['petits-pois', 'celeri'].includes(i.id))
  const leaf = veg.filter(i => has(i, 'leaf') && i.id !== 'pak-choi')
  const raw = veg.filter(i => ['tomate', 'concombre', 'carotte', 'radis', 'betterave', 'mais', 'chou-rouge', 'fenouil', 'poivron'].includes(i.id))
  const carb = P.filter(i => has(i, 'carb'))
  const grain = P.filter(i => has(i, 'grain'))
  const tuber = P.filter(i => ['pomme-de-terre', 'patate-douce'].includes(i.id))
  const cheese = P.filter(i => has(i, 'cheese'))
  const nuts = P.filter(i => has(i, 'nuts'))
  const fruit = P.filter(i => has(i, 'fruit'))
  const dairy = P.filter(i => has(i, 'dairy'))

  const make = (t: Template, needed: (Ingredient | undefined)[], extra: (Ingredient | undefined)[] = []): Recipe | null => {
    if (needed.some(i => !i)) return null
    const ids = [...new Set([...needed, ...extra].filter((i): i is Ingredient => !!i).map(i => i.id))]
    if (ids.length < needed.length) return null
    return build(t, ids)
  }

  const bowlProt = pick(mains, 0)
  const candidates: (Recipe | null)[] = [
    make('bol', [bowlProt, pick(carb.filter(c => c.id !== bowlProt?.id), 0), pick(veg, 0)], [pick(veg, 1)]),
    make('four', [pick(cookable, 1), pick(roast, 0), pick(tuber, 0)]),
    make('wok', [pick(cookable, 0), pick(solid, 1), pick(solid, 2)], [pick(grain, 1)]),
    pantry.has('oeuf') ? make('omelette', [INGREDIENT_MAP.get('oeuf'), pick(solid.length ? solid : veg, 1)], [pick(cheese, 0)]) : null,
    make('salade', [pick(prot, 1), pick(leaf, 0), pick(raw, 0)], [pick(nuts, 0)]),
    make('soupe', [pick(roast, 1), pick(roast, 2)], [pick(tuber, 1)]),
    pantry.has('flocons-avoine') ? make('matin', [INGREDIENT_MAP.get('flocons-avoine'), pick(dairy, 0), pick(fruit, 0)], [pick(nuts, 1)]) : null,
  ]
  const seen = new Set<string>()
  const ideas = candidates.filter((x): x is Recipe => !!x && !seen.has(x.id) && !!seen.add(x.id))
  const shift = ideas.length ? ((seed % ideas.length) + ideas.length) % ideas.length : 0
  return [...ideas.slice(shift), ...ideas.slice(0, shift)].slice(0, max)
}
