export type WeightUnit = 'kg' | 'lbs'
export type ImageStyle = 'photo' | 'svg'
export type Tab = 'home' | 'workout' | 'progress' | 'settings'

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
