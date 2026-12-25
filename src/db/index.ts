import Dexie, { type Table } from 'dexie'
import type {
  CompletedSet, CustomFood, Exercise, FoodEntry, NutritionSettings, PantryItem,
  Program, SavedRecipe, Session, Settings,
} from '../types'

class GymDB extends Dexie {
  exercises!: Table<Exercise, string>
  sessions!: Table<Session, string>
  settings!: Table<Settings, string>
  program!: Table<Program, string>
  foodLog!: Table<FoodEntry, string>
  nutrition!: Table<NutritionSettings, string>
  pantry!: Table<PantryItem, string>
  savedRecipes!: Table<SavedRecipe, string>
  customFoods!: Table<CustomFood, string>

  constructor() {
    super('gymtracker')
    this.version(1).stores({
      exercises: 'id, primaryMuscle, name, isCustom',
      sessions: 'id, startedAt, finishedAt, programDayId',
      settings: 'id',
      program: 'id',
    })
    // v2 : nutrition (les anciennes tables sont conservées telles quelles)
    this.version(2).stores({
      foodLog: 'id, date, meal, addedAt',
      nutrition: 'id',
      pantry: 'ingredientId',
      savedRecipes: 'id',
      customFoods: 'id',
    })
  }
}

export const db = new GymDB()

// ── Session helpers ────────────────────────────────────────────────────────

export async function createSession(dayId: string, dayName: string, exercises: Session['exercises']): Promise<string> {
  const id = crypto.randomUUID()
  await db.sessions.add({ id, programDayId: dayId, programDayName: dayName, startedAt: Date.now(), exercises })
  return id
}

export async function updateSessionExercise(
  sessionId: string,
  exerciseIdx: number,
  sets: CompletedSet[]
): Promise<void> {
  const session = await db.sessions.get(sessionId)
  if (!session) return
  const updated = [...session.exercises]
  updated[exerciseIdx] = { ...updated[exerciseIdx], sets }
  await db.sessions.update(sessionId, { exercises: updated })
}

export async function completeSession(sessionId: string): Promise<void> {
  await db.sessions.update(sessionId, { finishedAt: Date.now() })
  const program = await db.program.get('main')
  if (!program) return
  const next = (program.currentDayIndex + 1) % program.days.length
  await db.program.update('main', { currentDayIndex: next })
}

export async function deleteSession(sessionId: string): Promise<void> {
  await db.sessions.delete(sessionId)
}

export async function getLastSessionForDay(dayId: string): Promise<Session | undefined> {
  return db.sessions
    .where('programDayId').equals(dayId)
    .filter(s => s.finishedAt !== undefined)
    .last()
}

export async function getLastWeightForExercise(exerciseId: string): Promise<number> {
  const sessions = await db.sessions
    .filter(s => s.finishedAt !== undefined && s.exercises.some(e => e.exerciseId === exerciseId))
    .reverse()
    .limit(1)
    .toArray()
  if (!sessions.length) return 0
  const ex = sessions[0].exercises.find(e => e.exerciseId === exerciseId)
  if (!ex || !ex.sets.length) return 0
  const completedSets = ex.sets.filter(s => s.completed)
  return completedSets.length > 0 ? completedSets[completedSets.length - 1].weight : 0
}

