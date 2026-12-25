import { useSyncExternalStore } from 'react'
import { IDX, N_LEN, type NutrientVector } from '../data/nutrients'
import { loadFoods, normalize, type Food } from './foodDb'

// ── Clé API ───────────────────────────────────────────────────────────────
// Gardée hors de la base Dexie : elle ne part donc jamais dans la sauvegarde JSON.

const KEY_STORAGE = 'gymtracker-anthropic-key'
export const MODEL = 'claude-opus-5-6'

const getApiKey = () => localStorage.getItem(KEY_STORAGE) ?? ''

const listeners = new Set<() => void>()
function storeKey(key: string | null) {
  if (key) localStorage.setItem(KEY_STORAGE, key)
  else localStorage.removeItem(KEY_STORAGE)
  listeners.forEach(l => l())
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export const clearApiKey = () => storeKey(null)
/** Indique si une clé est enregistrée ; à jour partout, les écrans restant montés en permanence. */
export const useHasApiKey = () => useSyncExternalStore(subscribe, () => !!getApiKey())

// ── Erreurs lisibles ──────────────────────────────────────────────────────

export type PhotoErrorCode = 'key' | 'credit' | 'busy' | 'offline' | 'photo' | 'refused' | 'failed'

export const PHOTO_ERRORS: Record<PhotoErrorCode, string> = {
  key: 'Ta clé n’est pas acceptée. Vérifie-la ou crée-en une nouvelle.',
  credit: 'Ton compte Anthropic n’a pas assez de crédit. Ajoutes-en dans la page Billing de la Console.',
  busy: 'Le service est surchargé. Réessaie dans une minute.',
  offline: 'Impossible de joindre le service. Vérifie ta connexion internet.',
  photo: 'Cette image ne peut pas être lue. Essaie avec une autre photo.',
  refused: 'L’IA n’a pas voulu analyser cette photo. Essaie avec une autre.',
  failed: 'L’analyse n’a pas abouti. Réessaie.',
}

export class PhotoError extends Error {
  constructor(public code: PhotoErrorCode) {
    super(PHOTO_ERRORS[code])
  }
}

async function makeClient(apiKey: string) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk').catch(() => { throw new PhotoError('offline') })
  // Pas de serveur : c'est la clé personnelle de l'utilisateur, sur son propre appareil.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 90_000, maxRetries: 1 })
  const toPhotoError = (e: unknown): PhotoError => {
    if (e instanceof PhotoError) return e
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new PhotoError('key')
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError) return new PhotoError('busy')
    if (e instanceof Anthropic.APIConnectionError) return new PhotoError('offline')
    // L'API ne donne pas de type dédié au manque de crédit : 400 ou 402 avec « credit balance ».
    if (e instanceof Anthropic.APIError && (e.status === 402 || /credit balance/i.test(e.message))) return new PhotoError('credit')
    return new PhotoError('failed')
  }
  return { client, toPhotoError }
}

/** Vérifie la clé avec une requête gratuite, puis l'enregistre sur l'appareil. */
export async function saveApiKey(raw: string): Promise<void> {
  const key = raw.trim()
  const { client, toPhotoError } = await makeClient(key)
  try {
    await client.models.retrieve(MODEL)
  } catch (e) {
    throw toPhotoError(e)
  }
  storeKey(key)
}

// ── Image ─────────────────────────────────────────────────────────────────

const MAX_SIDE = 1024

/**
 * Réduit la photo en JPEG (data URL). Le passage par un canvas retire aussi la position GPS
 * et les autres métadonnées avant l'envoi.
 */
export async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  } catch {
    throw new PhotoError('photo')
  } finally {
    URL.revokeObjectURL(url)
  }
}

// ── Analyse ───────────────────────────────────────────────────────────────

export interface MealItem {
  id: string
  name: string
  grams: number
  per100: NutrientVector
  /** Aliment Ciqual utilisé, ou null si seules les macros estimées par l'IA sont connues. */
  source: string | null
  /** Déduit (huile de cuisson, sauce…) plutôt que vu sur la photo. */
  hidden: boolean
  unsure: boolean
}

export interface MealAnalysis {
  title: string
  items: MealItem[]
}

const SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Nom court du repas en français, 6 mots au plus' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Nom courant en français, ex. « Riz blanc »' },
          ciqual_name: { type: 'string', description: 'Nom proche de la table Ciqual avec l’état, ex. « Riz blanc, cuit », « Poulet, filet, sans peau, sauté/poêlé », « Huile d’olive »' },
          grams: { type: 'number', description: 'Poids estimé de la partie mangeable, tel que servi' },
          kcal_100g: { type: 'number' },
          protein_100g: { type: 'number' },
          carbs_100g: { type: 'number' },
          fat_100g: { type: 'number' },
          visible: { type: 'boolean', description: 'false si l’aliment est déduit et non vu' },
          confidence: { type: 'string', enum: ['high', 'low'] },
        },
        required: ['name', 'ciqual_name', 'grams', 'kcal_100g', 'protein_100g', 'carbs_100g', 'fat_100g', 'visible', 'confidence'],
        additionalProperties: false,
      },
    },
  },
  required: ['title', 'items'],
  additionalProperties: false,
} as const

const SYSTEM = `Tu estimes le contenu d'un repas à partir d'une photo, pour un journal alimentaire français.

Sépare le repas en aliments simples, chacun avec son poids tel que servi (cuit s'il est cuit). Pour un plat mélangé, donne ses composants principaux ; pour un produit composé courant (pizza, sushi, croissant), garde une seule ligne.

Pour le poids, sers-toi des repères de taille visibles : assiette (environ 26 cm), couverts, main, emballage. Les estimations sur photo sont souvent trop basses, surtout pour les grosses portions : tiens compte de l'épaisseur et de ce qui est caché dessous.

Ajoute sur une ligne à part, avec visible=false, la matière grasse ou la sauce que la préparation contient très probablement (poêlé, frit, assaisonné). N'en ajoute pas quand rien ne l'indique.

Mets confidence="low" quand l'aliment ou son poids est vraiment incertain. Si un emballage montre un poids ou des valeurs nutritionnelles lisibles, utilise-les.

Les précisions données par l'utilisateur sur son repas priment sur ce que tu vois. Si la photo ne montre rien à manger ni à boire, renvoie une liste vide.`

export async function analyzeMeal(photo: string, note: string, signal?: AbortSignal): Promise<MealAnalysis> {
  const { client, toPhotoError } = await makeClient(getApiKey())
  // « .mjs » explicite : Vite 5 ne résout pas la forme courte de ce module.
  const { betaJSONSchemaOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/json-schema.mjs')
  let output: unknown
  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // Si le modèle refuse à tort, l'API relance seule sur un modèle de secours.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: 'medium', format: betaJSONSchemaOutputFormat(SCHEMA) },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo.split(',')[1] } },
          { type: 'text', text: note.trim() ? `Précisions sur mon repas : ${note.trim()}` : 'Voici mon repas.' },
        ],
      }],
    }, { signal })
    if (res.stop_reason === 'refusal') throw new PhotoError('refused')
    if (res.stop_reason !== 'end_turn') throw new PhotoError('failed')
    output = res.parsed_output
  } catch (e) {
    throw toPhotoError(e)
  }
  return toAnalysis(output, await loadFoods().catch(() => new Map<string, Food>()))
}

const clamp = (v: unknown, max: number) => {
  const n = typeof v === 'number' && isFinite(v) ? v : 0
  return Math.min(max, Math.max(0, n))
}

/** Contrôle la réponse du modèle avant de s'en servir, puis rattache chaque aliment à Ciqual. */
export function toAnalysis(raw: unknown, foods: Map<string, Food>): MealAnalysis {
  const data = raw as { title?: unknown; items?: unknown } | null
  if (!data || !Array.isArray(data.items)) throw new PhotoError('failed')
  const items: MealItem[] = []
  for (const it of data.items as Record<string, unknown>[]) {
    const name = typeof it?.name === 'string' ? it.name.trim() : ''
    const grams = Math.round(clamp(it?.grams, 3000))
    if (!name || grams < 1) continue
    const macros = {
      kcal: clamp(it.kcal_100g, 900), protein: clamp(it.protein_100g, 100),
      carbs: clamp(it.carbs_100g, 100), fat: clamp(it.fat_100g, 100),
    }
    const food = matchFood(foods, typeof it.ciqual_name === 'string' ? it.ciqual_name : name, macros)
    const per100 = food?.per100 ?? new Array<number>(N_LEN).fill(0)
    if (!food) {
      per100[IDX.kcal] = macros.kcal || macros.protein * 4 + macros.carbs * 4 + macros.fat * 9
      per100[IDX.protein] = macros.protein
      per100[IDX.carbs] = macros.carbs
      per100[IDX.fat] = macros.fat
    }
    items.push({
      id: crypto.randomUUID(), name, grams, per100, source: food?.name ?? null,
      hidden: it.visible === false, unsure: it.confidence === 'low',
    })
  }
  const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Mon repas'
  return { title, items }
}

const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'au', 'aux', 'en', 'et', 'ou', 'sans', 'avec', 'a', 'l', 'd', 'non', 'maison'])
/** Noms trop vagues pour suffire seuls : « sauce épicée » n'est pas une béchamel. */
const VAGUE = new Set(['sauce', 'huile', 'soupe', 'salade', 'jus', 'pain', 'gateau', 'fromage', 'boisson', 'poisson', 'viande', 'plat', 'biscuit', 'creme', 'graine', 'farine', 'tarte'])
const words = (s: string) =>
  normalize(s).replace(/œ/g, 'oe').split(/[^a-z0-9%]+/).filter(w => w && !STOP.has(w)).map(w => (w.length > 3 ? w.replace(/[sx]$/, '') : w))

/**
 * Trouve l'aliment Ciqual correspondant. Le nom ne suffit pas (« riz » cru et cuit diffèrent du
 * simple au triple) : les valeurs doivent aussi rester proches de l'estimation du modèle.
 */
export function matchFood(
  foods: Map<string, Food>, query: string,
  m: { kcal: number; protein: number; carbs: number; fat: number },
): Food | null {
  const q = words(query)
  if (!q.length) return null
  let best: Food | null = null
  let bestScore = -Infinity
  for (const f of foods.values()) {
    const w = words(f.name)
    // Le premier mot est l'aliment lui-même : il doit être le même des deux côtés.
    if (w[0] !== q[0]) continue
    const overlap = q.filter(t => w.includes(t)).length / q.length
    if (overlap < 0.5) continue
    if (VAGUE.has(q[0]) && q.length > 1 && !q.slice(1).some(t => w.includes(t))) continue
    const kcal = f.per100[IDX.kcal]
    const gap = Math.abs(kcal - m.kcal)
    if (gap > Math.max(20, 0.35 * Math.max(kcal, m.kcal))) continue
    const macroGap =
      Math.abs(f.per100[IDX.protein] - m.protein) + Math.abs(f.per100[IDX.carbs] - m.carbs) + Math.abs(f.per100[IDX.fat] - m.fat)
    if (macroGap > 25) continue
    const score = overlap * 3 - macroGap / 20 - gap / Math.max(60, m.kcal) - w.length * 0.05
    if (score > bestScore) { best = f; bestScore = score }
  }
  return best
}
