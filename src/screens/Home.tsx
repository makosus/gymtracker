import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'framer-motion'
import { ChevronRight, Flame, Dumbbell, BedDouble, Play, Timer } from 'lucide-react'
import { db, createSession, getLastWeightForExercise } from '../db/index'
import { calculateStreak } from '../lib/calculations'
import type { Tab } from '../types'

interface HomeProps {
  activeSessionId: string | null
  onStartWorkout: (sessionId: string) => void
  onTabChange: (tab: Tab) => void
}

const DAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export default function Home({ activeSessionId, onStartWorkout, onTabChange }: HomeProps) {
  const program = useLiveQuery(() => db.program.get('main'))
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), [], [])
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [])
  const settings = useLiveQuery(() => db.settings.get('main'))

  const finished = useMemo(() => sessions.filter(s => s.finishedAt !== undefined), [sessions])
  const nextDay = program?.days[program.currentDayIndex]
  const streak = calculateStreak(finished)
  const unit = settings?.unit ?? 'kg'

  const today = new Date()
  const greeting = today.getHours() < 12 ? 'Bonjour' : today.getHours() < 18 ? 'Bon après-midi' : 'Bonsoir'

  const exerciseName = (id: string) => exercises.find(e => e.id === id)?.name ?? id

  const calendar = useMemo(() => {
    const done = new Set(finished.map(s => dayKey(new Date(s.startedAt))))
    const monday = new Date()
    monday.setHours(0, 0, 0, 0)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 28)
    return Array.from({ length: 35 }, (_, i) => {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      return { date, done: done.has(dayKey(date)), future: date.getTime() > Date.now() && dayKey(date) !== dayKey(new Date()) }
    })
  }, [finished])

  const weekCount = useMemo(() => {
    const monday = new Date()
    monday.setHours(0, 0, 0, 0)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    return finished.filter(s => s.startedAt >= monday.getTime()).length
  }, [finished])

  const activeSession = activeSessionId ? sessions.find(s => s.id === activeSessionId) : undefined
  const activeDone = activeSession?.exercises.reduce((a, e) => a + e.sets.filter(s => s.completed).length, 0) ?? 0
  const activeTotal = activeSession?.exercises.reduce((a, e) => a + e.sets.length, 0) ?? 0

  const handleStart = async () => {
    if (!nextDay || nextDay.isRest) return
    const exs = await Promise.all(
      nextDay.exercises.map(async planEx => {
        const lastWeight = await getLastWeightForExercise(planEx.exerciseId)
        return {
          exerciseId: planEx.exerciseId,
          exerciseName: exerciseName(planEx.exerciseId),
          sets: Array.from({ length: planEx.sets }, () => ({ weight: lastWeight, reps: planEx.targetReps, completed: false })),
        }
      })
    )
    onStartWorkout(await createSession(nextDay.id, nextDay.name, exs))
  }

  const selectDay = (index: number) => db.program.update('main', { currentDayIndex: index })

  const lastSession = finished[0]
  const lastVolume = lastSession
    ? lastSession.exercises.reduce((a, e) => a + e.sets.filter(s => s.completed).reduce((v, s) => v + s.weight * s.reps, 0), 0)
    : 0

  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-safe" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-4">

        <div className="flex items-start justify-between">
          <div>
            <p className="text-muted text-sm font-body">
              {greeting} · {today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <h1 className="font-display font-bold text-snow text-3xl mt-0.5">GymTracker</h1>
          </div>
          {streak > 0 && (
            <div className="flex items-center gap-1.5 bg-surface rounded-xl px-3 py-2 border border-gym-border">
              <Flame size={16} className="text-warm" />
              <span className="font-display font-bold text-snow text-lg font-tabular">{streak}</span>
              <span className="text-muted text-xs font-body">jour{streak > 1 ? 's' : ''}</span>
            </div>
          )}
        </div>

        {/* Hero */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: 'easeOut' }}>
          {!nextDay ? (
            <div className="card p-5 animate-pulse h-48" />
          ) : activeSession ? (
            <div className="relative overflow-hidden rounded-2xl border border-charge/50 bg-surface p-5 shadow-charge-sm">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-charge animate-pulse" />
                <span className="text-charge text-xs font-display font-semibold">Séance en cours</span>
              </div>
              <h2 className="font-display font-bold text-snow text-2xl mb-1">{activeSession.programDayName}</h2>
              <p className="text-muted text-sm font-body mb-4 font-tabular">{activeDone}/{activeTotal} séries terminées</p>
              <div className="h-1.5 bg-gym-border rounded-full overflow-hidden mb-5">
                <div className="h-full bg-charge rounded-full transition-all" style={{ width: `${activeTotal ? (activeDone / activeTotal) * 100 : 0}%` }} />
              </div>
              <button onClick={() => onTabChange('workout')} className="btn-primary w-full flex items-center justify-center gap-2" style={{ height: 52 }}>
                <Play size={16} fill="currentColor" /> Reprendre la séance
              </button>
            </div>
          ) : nextDay.isRest ? (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-1">
                <BedDouble size={16} className="text-muted" />
                <span className="text-muted text-xs font-body">Jour de repos</span>
              </div>
              <h2 className="font-display font-bold text-snow text-2xl mb-2">Récupère aujourd'hui</h2>
              <p className="text-muted text-sm font-body mb-4">
                Ensuite : <span className="text-snow font-medium">{program?.days[(program.currentDayIndex + 1) % program.days.length]?.name}</span>
              </p>
              <button
                onClick={() => selectDay((program!.currentDayIndex + 1) % program!.days.length)}
                className="btn-primary w-full" style={{ height: 52 }}
              >
                Passer au jour suivant
              </button>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border border-gym-border" style={{ background: 'linear-gradient(135deg, #111118 0%, #1a1a26 100%)' }}>
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-charge to-transparent opacity-60" />
              <div className="p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Dumbbell size={14} className="text-charge" />
                  <span className="text-charge text-xs font-display font-semibold">Prochaine séance</span>
                </div>
                <h2 className="font-display font-bold text-snow text-3xl mb-1">{nextDay.name}</h2>
                <p className="text-muted text-sm font-body mb-4">
                  {nextDay.exercises.length} exercices · {nextDay.exercises.reduce((s, e) => s + e.sets, 0)} séries
                  · ~{Math.round(nextDay.exercises.reduce((s, e) => s + e.sets * (e.restSeconds + 40), 0) / 60)} min
                </p>
                <ul className="space-y-1.5 mb-5">
                  {nextDay.exercises.slice(0, 4).map(planEx => (
                    <li key={planEx.exerciseId} className="flex items-center justify-between text-sm font-body">
                      <span className="text-snow truncate">{exerciseName(planEx.exerciseId)}</span>
                      <span className="text-muted font-tabular ml-3 flex-shrink-0">{planEx.sets}×{planEx.targetReps}</span>
                    </li>
                  ))}
                  {nextDay.exercises.length > 4 && (
                    <li className="text-muted text-xs font-body">+ {nextDay.exercises.length - 4} autres exercices</li>
                  )}
                </ul>
                <button onClick={handleStart} className="btn-primary w-full flex items-center justify-center gap-2" style={{ height: 52 }}>
                  <Play size={16} fill="currentColor" /> Démarrer la séance
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Cycle */}
        {program && (
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-semibold text-snow text-sm">Cycle</h2>
              <button onClick={() => onTabChange('settings')} className="text-xs text-muted flex items-center gap-0.5 active:opacity-70">
                Programme <ChevronRight size={12} />
              </button>
            </div>
            <div className="flex gap-2">
              {program.days.map((day, i) => {
                const current = i === program.currentDayIndex
                return (
                  <button
                    key={day.id}
                    onClick={() => selectDay(i)}
                    aria-label={`Choisir ${day.name}`}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-display font-semibold transition-colors active:scale-95 ${
                      current ? 'bg-charge-dim border-charge text-charge' : 'bg-surface-raised border-gym-border text-muted'
                    }`}
                  >
                    {day.isRest ? <BedDouble size={14} className="mx-auto" /> : day.name.split(/[ +]/)[0]}
                  </button>
                )
              })}
            </div>
            <p className="text-muted text-[11px] font-body mt-2">Touche un jour pour le faire passer en premier.</p>
          </div>
        )}

        {/* Calendar */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold text-snow text-sm">5 dernières semaines</h2>
            <span className="text-muted text-xs font-body">{weekCount} séance{weekCount > 1 ? 's' : ''} cette semaine</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {DAY_LABELS.map((d, i) => (
              <div key={i} className="text-center text-muted text-[10px] font-body">{d}</div>
            ))}
            {calendar.map(({ date, done, future }, i) => {
              const isToday = dayKey(date) === dayKey(today)
              return (
                <div
                  key={i}
                  className={`aspect-square rounded-lg flex items-center justify-center text-[11px] font-display font-semibold font-tabular ${
                    done ? 'bg-charge text-void'
                    : isToday ? 'border border-charge/60 text-snow'
                    : future ? 'text-gym-border'
                    : 'bg-surface-raised text-muted'
                  }`}
                >
                  {date.getDate()}
                </div>
              )
            })}
          </div>
        </div>

        {/* Last session */}
        {lastSession ? (
          <div className="card p-4">
            <h2 className="font-display font-semibold text-snow text-sm mb-2">Dernière séance</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-snow font-display font-medium">{lastSession.programDayName}</p>
                <p className="text-muted text-xs font-body">
                  {new Date(lastSession.startedAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display font-bold text-snow font-tabular">
                  {lastVolume >= 1000 ? `${(lastVolume / 1000).toFixed(1)} t` : `${Math.round(lastVolume)} ${unit}`}
                </p>
                <p className="text-muted text-xs font-body flex items-center gap-1 justify-end">
                  <Timer size={10} />
                  {lastSession.finishedAt ? Math.round((lastSession.finishedAt - lastSession.startedAt) / 60000) : 0} min
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="card p-5 text-center">
            <p className="text-snow font-display font-semibold mb-1">Aucune séance enregistrée</p>
            <p className="text-muted text-sm font-body">Lance la première pour voir ton historique ici.</p>
          </div>
        )}
      </div>
    </div>
  )
}
