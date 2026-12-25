export type WeightUnit = 'kg' | 'lbs'
export type ImageStyle = 'photo' | 'svg'
export type Tab = 'home' | 'workout' | 'nutrition' | 'recipes' | 'progress' | 'settings'

export type MuscleGroup =
  | 'Quadriceps'
  | 'Ischio-jambiers'
  | 'Fessiers'
  | 'Mollets'
  | 'Pectoraux'
  | 'Dorsaux'
  | 'Épaules'
  | 'Biceps'
  | 'Triceps'
  | 'Abdominaux'
  | 'Trapèzes'
  | 'Avant-bras'

export interface Exercise {
  id: string
  name: string
  primaryMuscle: MuscleGroup
  secondaryMuscles: MuscleGroup[]
  photoRef?: string
  defaultRestSeconds: number
  isCustom: boolean
  createdAt: number
}

export interface PlanExercise {
  exerciseId: string
  order: number
  sets: number
  targetReps: number
  restSeconds: number
  weightStep: number
}

export interface ProgramDay {
  id: string
  name: string
  isRest: boolean
  exercises: PlanExercise[]
}

export interface Program {
  id: 'main'
  days: ProgramDay[]
  currentDayIndex: number
}

export interface CompletedSet {
  weight: number
  reps: number
  completed: boolean
  timestamp?: number
}

export interface SessionExercise {
  exerciseId: string
  exerciseName: string
  sets: CompletedSet[]
  notes?: string
}

export interface Session {
  id: string
  programDayId: string
  programDayName: string
  startedAt: number
  finishedAt?: number
  exercises: SessionExercise[]
}

export interface Settings {
  id: 'main'
  unit: WeightUnit
  weightStep: number
  defaultRestSeconds: number
  imageStyle: ImageStyle
}

export interface PRRecord {
  exerciseId: string
  exerciseName: string
  weight: number
  reps: number
  oneRM: number
  date: number
}

// ── Nutrition ──────────────────────────────────────────────────────────────

export type MealId = 'breakfast' | 'lunch' | 'dinner' | 'snack'

/** Une ligne du journal : instantané des nutriments de la portion (indépendant de la base). */
export interface FoodEntry {
  id: string
  /** Jour local au format YYYY-MM-DD. */
  date: string
  meal: MealId
  name: string
  grams: number
  /** Nutriments de la portion, 34 valeurs (ordre NUTRIENT_KEYS). */
  n: number[]
  addedAt: number
}

export type Sex = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high' | 'athlete'
export type NutritionGoal = 'lose' | 'maintain' | 'gain'

export interface NutritionProfile {
  sex: Sex
  age: number
  weightKg: number
  heightCm: number
  activity: ActivityLevel
  goal: NutritionGoal
}

export interface NutritionSettings {
  id: 'main'
  profile: NutritionProfile
  /** Objectifs journaliers (modifiables à la main). */
  kcal: number
  protein: number
  carbs: number
  fat: number
}

export interface PantryItem {
  ingredientId: string
  addedAt: number
}

export interface SavedRecipe {
  /** Identifiant de recette du livre (ou d'une idée générée). */
  id: string
  savedAt: number
}

export interface CustomFood {
  id: string
  name: string
  per100: number[]
  createdAt: number
}
