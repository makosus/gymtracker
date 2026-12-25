import { db } from './index'
import type { Exercise, ProgramDay, Settings } from '../types'

const exercises: Exercise[] = [
  // ── Jambes ──────────────────────────────────────────────────
  { id: 'squat', name: 'Squat', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Fessiers', 'Ischio-jambiers'], photoRef: 'Barbell_Squat', defaultRestSeconds: 120, isCustom: false, createdAt: 0 },
  { id: 'leg-press', name: 'Presse à cuisses', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Fessiers'], photoRef: 'Leg_Press', defaultRestSeconds: 90, isCustom: false, createdAt: 0 },
  { id: 'rdl', name: 'Soulevé de terre roumain', primaryMuscle: 'Ischio-jambiers', secondaryMuscles: ['Fessiers', 'Dorsaux'], photoRef: 'Romanian_Deadlift', defaultRestSeconds: 120, isCustom: false, createdAt: 0 },
  { id: 'leg-extension', name: 'Leg Extension', primaryMuscle: 'Quadriceps', secondaryMuscles: [], photoRef: 'Leg_Extension', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'leg-curl', name: 'Leg Curl', primaryMuscle: 'Ischio-jambiers', secondaryMuscles: [], photoRef: 'Lying_Leg_Curls', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'calf-raise', name: 'Mollets debout', primaryMuscle: 'Mollets', secondaryMuscles: [], photoRef: 'Standing_Calf_Raises', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'cable-crunch', name: 'Crunch à la poulie', primaryMuscle: 'Abdominaux', secondaryMuscles: [], photoRef: 'Cable_Crunch', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'hanging-leg-raise', name: 'Relevé de jambes suspendu', primaryMuscle: 'Abdominaux', secondaryMuscles: [], photoRef: 'Hanging_Leg_Raise', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },

  // ── Pecs + Dos ───────────────────────────────────────────────
  { id: 'bench-press', name: 'Développé couché', primaryMuscle: 'Pectoraux', secondaryMuscles: ['Triceps', 'Épaules'], photoRef: 'Barbell_Bench_Press_-_Medium_Grip', defaultRestSeconds: 120, isCustom: false, createdAt: 0 },
  { id: 'incline-db-press', name: 'Développé incliné haltères', primaryMuscle: 'Pectoraux', secondaryMuscles: ['Triceps', 'Épaules'], photoRef: 'Incline_Dumbbell_Press', defaultRestSeconds: 90, isCustom: false, createdAt: 0 },
  { id: 'cable-fly', name: 'Écarté à la poulie', primaryMuscle: 'Pectoraux', secondaryMuscles: [], photoRef: 'Cable_crossover', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'pull-up', name: 'Tractions', primaryMuscle: 'Dorsaux', secondaryMuscles: ['Biceps'], photoRef: 'Pullups', defaultRestSeconds: 120, isCustom: false, createdAt: 0 },
  { id: 'barbell-row', name: 'Rowing barre', primaryMuscle: 'Dorsaux', secondaryMuscles: ['Biceps', 'Trapèzes'], photoRef: 'Bent_Over_Barbell_Row', defaultRestSeconds: 120, isCustom: false, createdAt: 0 },
  { id: 'lat-pulldown', name: 'Tirage vertical', primaryMuscle: 'Dorsaux', secondaryMuscles: ['Biceps'], photoRef: 'Wide-Grip_Lat_Pulldown', defaultRestSeconds: 90, isCustom: false, createdAt: 0 },

  // ── Bras ─────────────────────────────────────────────────────
  { id: 'barbell-curl', name: 'Curl barre', primaryMuscle: 'Biceps', secondaryMuscles: ['Avant-bras'], photoRef: 'Barbell_Curl', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'hammer-curl', name: 'Curl marteau', primaryMuscle: 'Biceps', secondaryMuscles: ['Avant-bras'], photoRef: 'Hammer_Curls', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'incline-curl', name: 'Curl incliné', primaryMuscle: 'Biceps', secondaryMuscles: [], photoRef: 'Incline_Dumbbell_Curl', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'skull-crusher', name: 'Barre au front', primaryMuscle: 'Triceps', secondaryMuscles: [], photoRef: 'Barbell_Skull_Crushers', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'cable-tricep', name: 'Extension triceps poulie', primaryMuscle: 'Triceps', secondaryMuscles: [], photoRef: 'Triceps_Pushdown', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'dips', name: 'Dips', primaryMuscle: 'Triceps', secondaryMuscles: ['Pectoraux', 'Épaules'], photoRef: 'Dips_-_Chest_Version', defaultRestSeconds: 90, isCustom: false, createdAt: 0 },

  // ── Épaules ──────────────────────────────────────────────────
  { id: 'ohp', name: 'Développé militaire', primaryMuscle: 'Épaules', secondaryMuscles: ['Triceps'], photoRef: 'Barbell_Shoulder_Press', defaultRestSeconds: 120, isCustom: false, createdAt: 0 },
  { id: 'lateral-raise', name: 'Élévations latérales', primaryMuscle: 'Épaules', secondaryMuscles: [], photoRef: 'Side_Lateral_Raise', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'reverse-fly', name: 'Oiseau / Reverse Fly', primaryMuscle: 'Épaules', secondaryMuscles: ['Trapèzes'], photoRef: 'Reverse_Flyes', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'face-pull', name: 'Face Pull', primaryMuscle: 'Épaules', secondaryMuscles: ['Trapèzes'], photoRef: 'Face_Pull', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
  { id: 'shrugs', name: 'Shrugs', primaryMuscle: 'Trapèzes', secondaryMuscles: [], photoRef: 'Barbell_Shrug', defaultRestSeconds: 60, isCustom: false, createdAt: 0 },
]

function makePlanEx(id: string, order: number, sets: number, reps: number, rest: number, step = 2.5): import('../types').PlanExercise {
  return { exerciseId: id, order, sets, targetReps: reps, restSeconds: rest, weightStep: step }
}

const programDays: ProgramDay[] = [
  {
    id: 'day-legs',
    name: 'Jambes + Abdos',
    isRest: false,
    exercises: [
      makePlanEx('squat', 0, 4, 8, 120, 2.5),
      makePlanEx('leg-press', 1, 4, 10, 90, 5),
      makePlanEx('rdl', 2, 3, 10, 120, 2.5),
      makePlanEx('leg-extension', 3, 3, 12, 60, 2.5),
      makePlanEx('leg-curl', 4, 3, 12, 60, 2.5),
      makePlanEx('calf-raise', 5, 4, 15, 60, 5),
      makePlanEx('cable-crunch', 6, 3, 15, 60, 2.5),
      makePlanEx('hanging-leg-raise', 7, 3, 12, 60, 0),
    ],
  },
  {
    id: 'day-chest-back',
    name: 'Pecs + Dos',
    isRest: false,
    exercises: [
      makePlanEx('bench-press', 0, 4, 8, 120, 2.5),
      makePlanEx('incline-db-press', 1, 3, 10, 90, 2),
      makePlanEx('cable-fly', 2, 3, 12, 60, 2.5),
      makePlanEx('pull-up', 3, 4, 8, 120, 0),
      makePlanEx('barbell-row', 4, 4, 8, 120, 2.5),
      makePlanEx('lat-pulldown', 5, 3, 10, 90, 2.5),
    ],
  },
  {
    id: 'day-arms',
    name: 'Bras',
    isRest: false,
    exercises: [
      makePlanEx('barbell-curl', 0, 4, 10, 60, 2.5),
      makePlanEx('hammer-curl', 1, 3, 12, 60, 2),
      makePlanEx('incline-curl', 2, 3, 12, 60, 2),
      makePlanEx('skull-crusher', 3, 4, 10, 60, 2.5),
      makePlanEx('cable-tricep', 4, 3, 12, 60, 2.5),
      makePlanEx('dips', 5, 3, 10, 90, 0),
    ],
  },
  {
    id: 'day-shoulders',
    name: 'Épaules',
    isRest: false,
    exercises: [
      makePlanEx('ohp', 0, 4, 8, 120, 2.5),
      makePlanEx('lateral-raise', 1, 4, 15, 60, 1),
      makePlanEx('reverse-fly', 2, 3, 15, 60, 1),
      makePlanEx('face-pull', 3, 3, 15, 60, 2.5),
      makePlanEx('shrugs', 4, 3, 12, 60, 5),
    ],
  },
  {
    id: 'day-rest',
    name: 'Repos',
    isRest: true,
    exercises: [],
  },
]

const defaultSettings: Settings = {
  id: 'main',
  unit: 'kg',
  weightStep: 2.5,
  defaultRestSeconds: 90,
  imageStyle: 'svg',
}

export async function seedIfEmpty(): Promise<void> {
  await db.transaction('rw', db.exercises, db.program, db.settings, async () => {
    const count = await db.settings.count()
    if (count > 0) return
    await db.exercises.bulkAdd(exercises)
    await db.program.add({ id: 'main', days: programDays, currentDayIndex: 0 })
    await db.settings.add(defaultSettings)
  })
}
