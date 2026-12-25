import type { Session, CompletedSet, PRRecord } from '../types'

export function estimateOneRM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30))
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function calculateStreak(sessions: Session[]): number {
  const doneDays = new Set(
    sessions
      .filter(s => s.finishedAt !== undefined)
      .map(s => toDateKey(new Date(s.startedAt)))
  )
  if (doneDays.size === 0) return 0

  const today = toDateKey(new Date())
  const yesterday = toDateKey(addDays(new Date(), -1))
  if (!doneDays.has(today) && !doneDays.has(yesterday)) return 0

  const startDate = doneDays.has(today) ? new Date() : addDays(new Date(), -1)
  let streak = 0
  let current = new Date(startDate)
  current.setHours(0, 0, 0, 0)

  for (let i = 0; i < 365; i++) {
    if (doneDays.has(toDateKey(current))) {
      streak++
      current = addDays(current, -1)
    } else {
      break
    }
  }
  return streak
}

export function getCalendarDays(sessions: Session[], weeks = 5): { date: Date; hasSession: boolean }[] {
  const doneDays = new Set(
    sessions
      .filter(s => s.finishedAt !== undefined)
      .map(s => toDateKey(new Date(s.startedAt)))
  )
  const days: { date: Date; hasSession: boolean }[] = []
  const totalDays = weeks * 7
  for (let i = totalDays - 1; i >= 0; i--) {
    const d = addDays(new Date(), -i)
    days.push({ date: d, hasSession: doneDays.has(toDateKey(d)) })
  }
  return days
}

export function getSuggestedWeight(
  lastSets: CompletedSet[],
  targetReps: number,
  weightStep: number
): { suggest: boolean; newWeight: number } {
  if (lastSets.length === 0) return { suggest: false, newWeight: 0 }
  const allCompleted = lastSets.every(s => s.completed && s.reps >= targetReps)
  const currentWeight = lastSets[0]?.weight ?? 0
  if (allCompleted) return { suggest: true, newWeight: currentWeight + weightStep }
  return { suggest: false, newWeight: currentWeight }
}

export function getExercisePRs(sessions: Session[]): Map<string, PRRecord> {
  const prs = new Map<string, PRRecord>()
  for (const session of sessions) {
    if (!session.finishedAt) continue
    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        if (!set.completed || set.weight <= 0) continue
        const orm = estimateOneRM(set.weight, set.reps)
        const existing = prs.get(ex.exerciseId)
        if (!existing || orm > existing.oneRM) {
          prs.set(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            weight: set.weight,
            reps: set.reps,
            oneRM: orm,
            date: session.startedAt,
          })
        }
      }
    }
  }
  return prs
}

export function formatWeight(weight: number, unit: 'kg' | 'lbs'): string {
  if (unit === 'lbs') return `${Math.round(weight * 2.20462)} lbs`
  return `${weight} kg`
}

export function getVolume(sets: CompletedSet[]): number {
  return sets
    .filter(s => s.completed)
    .reduce((acc, s) => acc + s.weight * s.reps, 0)
}
