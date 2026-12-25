import { db } from '../db'
import { IDX, N_LEN, zeroVector, scaleVector, type NutrientVector } from '../data/nutrients'
import type { ActivityLevel, FoodEntry, MealId, NutritionGoal, NutritionProfile, NutritionSettings } from '../types'

export const MEALS: { id: MealId; label: string; emoji: string }[] = [
  { id: 'breakfast', label: 'Petit-déjeuner', emoji: '🥣' },
  { id: 'lunch', label: 'Déjeuner', emoji: '🍽️' },
  { id: 'snack', label: 'Collation', emoji: '🍎' },
  { id: 'dinner', label: 'Dîner', emoji: '🌙' },
]

export const ACTIVITY_LABELS: Record<ActivityLevel, { label: string; hint: string; factor: number }> = {
  sedentary: { label: 'Sédentaire', hint: 'Peu ou pas de sport', factor: 1.2 },
  light: { label: 'Légère', hint: '1-3 séances / semaine', factor: 1.375 },
  moderate: { label: 'Modérée', hint: '3-5 séances / semaine', factor: 1.55 },
  high: { label: 'Élevée', hint: '6-7 séances / semaine', factor: 1.725 },
  athlete: { label: 'Très élevée', hint: 'Travail physique + sport', factor: 1.9 },
}

export const GOAL_LABELS: Record<NutritionGoal, { label: string; delta: number }> = {
  lose: { label: 'Perdre du gras', delta: -0.15 },
  maintain: { label: 'Maintenir', delta: 0 },
  gain: { label: 'Prendre du muscle', delta: 0.1 },
}

export const DEFAULT_PROFILE: NutritionProfile = {
  sex: 'male',
  age: 25,
  weightKg: 75,
  heightCm: 178,
  activity: 'moderate',
  goal: 'maintain',
}

/** Objectifs calculés avec Mifflin-St Jeor : protéines 1,9 g/kg, lipides ~27 %, le reste en glucides. */
export function computeGoals(p: NutritionProfile): Pick<NutritionSettings, 'kcal' | 'protein' | 'carbs' | 'fat'> {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161)
  const tdee = bmr * ACTIVITY_LABELS[p.activity].factor
  const kcal = Math.round((tdee * (1 + GOAL_LABELS[p.goal].delta)) / 10) * 10
  const protein = Math.round(p.weightKg * (p.goal === 'lose' ? 2.1 : 1.9))
  const fat = Math.round((kcal * 0.27) / 9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { kcal, protein, carbs, fat }
}

export async function getNutritionSettings(): Promise<NutritionSettings> {
  const existing = await db.nutrition.get('main')
  if (existing) return existing
  const created: NutritionSettings = { id: 'main', profile: DEFAULT_PROFILE, ...computeGoals(DEFAULT_PROFILE) }
  await db.nutrition.put(created)
  return created
}

export function dateKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dateKey(new Date(y, m - 1, d + days))
}

export function formatDateLabel(key: string): string {
  const today = dateKey()
  if (key === today) return "Aujourd'hui"
  if (key === shiftDate(today, -1)) return 'Hier'
  if (key === shiftDate(today, 1)) return 'Demain'
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function sumEntries(entries: Pick<FoodEntry, 'n'>[]): NutrientVector {
  const out = zeroVector()
  for (const e of entries) for (let i = 0; i < N_LEN; i++) out[i] += e.n[i] ?? 0
  return out
}

/** Nutriments d'une portion à partir de la valeur pour 100 g. */
export function portion(per100: NutrientVector, grams: number): NutrientVector {
  return scaleVector(per100, grams / 100)
}

export async function addFoodEntry(entry: Omit<FoodEntry, 'id' | 'addedAt'>): Promise<void> {
  await db.foodLog.add({ ...entry, id: crypto.randomUUID(), addedAt: Date.now() })
}

export const macroOf = (v: NutrientVector) => ({
  kcal: v[IDX.kcal],
  protein: v[IDX.protein],
  carbs: v[IDX.carbs],
  fat: v[IDX.fat],
})
