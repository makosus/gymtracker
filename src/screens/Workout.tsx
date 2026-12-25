import { useState, useEffect, useCallback, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Plus, Minus, X, Zap, Dumbbell, ChevronRight } from 'lucide-react'
import {
  db, updateSessionExercise, completeSession,
  createSession, getLastWeightForExercise, getLastSessionForDay,
} from '../db/index'
import { getSuggestedWeight } from '../lib/calculations'
import type { CompletedSet, SessionExercise } from '../types'

interface WorkoutProps {
  sessionId: string | null
  onFinish: () => void
  onStart: (sessionId: string) => void
}

// ── Exercise photo with graceful fallback ──────────────────────────────────

function ExercisePhoto({ photoRef, name }: { photoRef?: string; name: string }) {
  const [err, setErr] = useState(false)
  if (!photoRef || err) {
    return (
      <div className="w-full h-28 bg-surface-raised flex items-center justify-center rounded-t-2xl">
        <Dumbbell size={36} className="text-muted opacity-30" />
      </div>
    )
  }
  return (
    <div className="relative w-full h-28 overflow-hidden rounded-t-2xl">
      <img
        src={`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${photoRef}/0.jpg`}
        alt={name}
        onError={() => setErr(true)}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
    </div>
  )
}

// ── Circular rest timer ────────────────────────────────────────────────────

function CircleTimer({ seconds, total, onSkip }: { seconds: number; total: number; onSkip: () => void }) {
  const r = 22
  const circ = 2 * Math.PI * r
  const progress = total > 0 ? seconds / total : 0
  const offset = circ * (1 - progress)

  return (
    <motion.div
      initial={{ opacity: 0, y: -48 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -48 }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      className="border-b border-charge bg-charge-dim px-4 py-2 flex items-center gap-3 flex-shrink-0"
    >
      <svg width={56} height={56} viewBox="0 0 56 56" className="flex-shrink-0 -rotate-90">
        <circle cx={28} cy={28} r={r} fill="none" stroke="#2A2A3A" strokeWidth={4} />
        <circle
          cx={28} cy={28} r={r} fill="none"
          stroke="#39FF14" strokeWidth={4}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
        <text
          x={28} y={28}
          textAnchor="middle" dominantBaseline="central"
          fontSize={13}
          fill="#F0F0FF"
          fontFamily="'Space Grotesk', sans-serif"
          fontWeight="700"
          transform="rotate(90, 28, 28)"
        >
          {seconds}
        </text>
      </svg>
      <div className="flex-1 min-w-0">
        <p className="text-charge font-display font-bold text-sm">Repos en cours</p>
        <p className="text-muted text-xs font-body">Reprends quand tu es prêt</p>
      </div>
      <button
        onClick={onSkip}
        className="flex items-center gap-1 text-muted text-xs font-display font-semibold active:text-snow px-2.5 py-1.5 rounded-lg bg-surface-raised border border-gym-border"
      >
        <X size={12} /> Passer
      </button>
    </motion.div>
  )
}

// ── Overload suggestion chip ───────────────────────────────────────────────

function OverloadChip({ weight, unit, onApply }: { weight: number; unit: string; onApply: () => void }) {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      onClick={onApply}
      className="inline-flex items-center gap-1.5 text-xs font-display font-semibold bg-surface-raised border border-charge/40 text-charge px-3 py-1.5 rounded-full active:scale-95 transition-transform"
    >
      <Zap size={11} />
      Essaie {weight} {unit}
      <ChevronRight size={11} />
    </motion.button>
  )
}

// ── Set row ────────────────────────────────────────────────────────────────

interface SetRowProps {
  index: number
  set: CompletedSet
  unit: string
  onWeightChange: (delta: number) => void
  onRepsChange: (delta: number) => void
  onToggle: () => void
}

function SetRow({ index, set, unit, onWeightChange, onRepsChange, onToggle }: SetRowProps) {
  return (
    <motion.div
      layout
      animate={set.completed
        ? { backgroundColor: 'rgba(57,255,20,0.08)' }
        : { backgroundColor: 'rgba(28,28,40,1)' }
      }
      transition={{ duration: 0.25 }}
      className="flex items-center gap-2 rounded-xl px-3 py-2.5"
    >
      <span className="text-muted text-xs font-display font-bold w-5 text-center flex-shrink-0">{index + 1}</span>

      {/* Weight */}
      <div className="flex items-center gap-1 flex-1">
        <button
          onClick={() => onWeightChange(-1)}
          className="w-8 h-8 rounded-lg bg-surface border border-gym-border flex items-center justify-center active:scale-90 transition-transform flex-shrink-0"
        >
          <Minus size={13} className="text-muted" />
        </button>
        <div className="text-center min-w-[60px]">
          <span className="font-display font-bold text-snow text-base font-tabular">{set.weight}</span>
          <span className="text-muted text-xs ml-0.5 font-body">{unit}</span>
        </div>
        <button
          onClick={() => onWeightChange(1)}
          className="w-8 h-8 rounded-lg bg-surface border border-gym-border flex items-center justify-center active:scale-90 transition-transform flex-shrink-0"
        >
          <Plus size={13} className="text-muted" />
        </button>
      </div>

      {/* Reps */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onRepsChange(-1)}
          className="w-8 h-8 rounded-lg bg-surface border border-gym-border flex items-center justify-center active:scale-90 transition-transform flex-shrink-0"
        >
          <Minus size={13} className="text-muted" />
        </button>
        <div className="text-center min-w-[52px]">
          <span className="font-display font-bold text-snow text-base font-tabular">{set.reps}</span>
          <span className="text-muted text-xs ml-0.5 font-body">reps</span>
        </div>
        <button
          onClick={() => onRepsChange(1)}
          className="w-8 h-8 rounded-lg bg-surface border border-gym-border flex items-center justify-center active:scale-90 transition-transform flex-shrink-0"
        >
          <Plus size={13} className="text-muted" />
        </button>
      </div>

      {/* Check */}
      <motion.button
        onClick={onToggle}
        whileTap={{ scale: 0.82 }}
        animate={set.completed ? { scale: [1, 1.3, 1] } : {}}
        transition={{ duration: 0.3 }}
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
          set.completed ? 'bg-charge shadow-charge' : 'bg-surface border-2 border-gym-border'
        }`}
      >
        <Check size={18} strokeWidth={3} className={set.completed ? 'text-void' : 'text-muted'} />
      </motion.button>
    </motion.div>
  )
}

// ── Exercise card ──────────────────────────────────────────────────────────

interface ExerciseCardProps {
  sessionEx: SessionExercise
  exIdx: number
  photoRef?: string
  secondaryMuscles?: string[]
  planEx?: { sets: number; targetReps: number; restSeconds: number }
  unit: string
  suggestion: number | null
  cardRef: (el: HTMLDivElement | null) => void
  onWeightChange: (setIdx: number, delta: number) => void
  onWeightChangeAll: (delta: number) => void
  onRepsChange: (setIdx: number, delta: number) => void
  onToggle: (setIdx: number) => void
  onApplySuggestion: () => void
}

function ExerciseCard({
  sessionEx, photoRef, secondaryMuscles, planEx, unit, suggestion,
  cardRef, onWeightChange, onWeightChangeAll, onRepsChange, onToggle, onApplySuggestion,
}: ExerciseCardProps) {
  const allDone = sessionEx.sets.every(s => s.completed)
  const doneSets = sessionEx.sets.filter(s => s.completed).length

  return (
    <motion.div
      ref={cardRef}
      layout
      style={{ borderColor: allDone ? 'rgba(57,255,20,0.45)' : 'rgba(42,42,58,1)' }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border overflow-hidden bg-surface"
    >
      <ExercisePhoto photoRef={photoRef} name={sessionEx.exerciseName} />

      <div className="p-4 pt-3">
        {/* Name + completion tick */}
        <div className="flex items-start justify-between mb-0.5">
          <h3 className="font-display font-bold text-snow text-lg leading-tight">{sessionEx.exerciseName}</h3>
          <AnimatePresence>
            {allDone && (
              <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0 }}>
                <Check size={18} className="text-charge mt-0.5" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="text-muted text-xs font-body mb-3">
          {planEx ? `${planEx.sets}×${planEx.targetReps} reps` : `${sessionEx.sets.length} séries`}
          {secondaryMuscles?.length ? ` · ${secondaryMuscles[0]}` : ''}
        </p>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5 mb-3">
          {sessionEx.sets.map((s, i) => (
            <motion.div
              key={i}
              animate={{ backgroundColor: s.completed ? '#39FF14' : '#2A2A3A' }}
              transition={{ duration: 0.3 }}
              className="h-1.5 flex-1 rounded-full"
            />
          ))}
          <span className="text-muted text-xs font-display font-semibold ml-1 font-tabular">
            {doneSets}/{sessionEx.sets.length}
          </span>
        </div>

        {/* Suggestion chip */}
        <AnimatePresence>
          {suggestion !== null && !allDone && (
            <motion.div className="mb-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <OverloadChip weight={suggestion} unit={unit} onApply={onApplySuggestion} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick weight adjust */}
        <div className="flex items-center gap-2 pb-3 mb-2 border-b border-gym-border">
          <span className="text-muted text-xs font-body flex-1">Ajuster tout</span>
          <button onClick={() => onWeightChangeAll(-1)} className="w-8 h-8 rounded-lg bg-surface-raised border border-gym-border flex items-center justify-center active:scale-90 transition-transform">
            <Minus size={13} className="text-muted" />
          </button>
          <span className="font-display font-bold text-snow text-sm font-tabular w-16 text-center">
            {sessionEx.sets[0]?.weight ?? 0} {unit}
          </span>
          <button onClick={() => onWeightChangeAll(1)} className="w-8 h-8 rounded-lg bg-surface-raised border border-gym-border flex items-center justify-center active:scale-90 transition-transform">
            <Plus size={13} className="text-muted" />
          </button>
        </div>

        {/* Set rows */}
        <div className="space-y-1.5">
          {sessionEx.sets.map((set, setIdx) => (
            <SetRow
              key={setIdx}
              index={setIdx}
              set={set}
              unit={unit}
              onWeightChange={delta => onWeightChange(setIdx, delta)}
              onRepsChange={delta => onRepsChange(setIdx, delta)}
              onToggle={() => onToggle(setIdx)}
            />
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ── Main screen ────────────────────────────────────────────────────────────

export default function Workout({ sessionId, onFinish, onStart }: WorkoutProps) {
  const session = useLiveQuery(
    async () => (sessionId ? await db.sessions.get(sessionId) : undefined),
    [sessionId]
  )
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [])
  const program = useLiveQuery(() => db.program.get('main'))
  const settings = useLiveQuery(() => db.settings.get('main'))

  const [restTime, setRestTime] = useState<number | null>(null)
  const [restTotal, setRestTotal] = useState(90)
  const [suggestions, setSuggestions] = useState<Record<string, number | null>>({})
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  // Load overload suggestions once per session
  useEffect(() => {
    if (!session || !settings || !program) return
    getLastSessionForDay(session.programDayId).then(last => {
      if (!last) return
      const map: Record<string, number | null> = {}
      const day = program.days.find(d => d.id === session.programDayId)
      for (const ex of last.exercises) {
        const planEx = day?.exercises.find(e => e.exerciseId === ex.exerciseId)
        if (!planEx) continue
        const { suggest, newWeight } = getSuggestedWeight(ex.sets, planEx.targetReps, settings.weightStep)
        map[ex.exerciseId] = suggest ? newWeight : null
      }
      setSuggestions(map)
    })
  }, [session?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Rest timer countdown
  useEffect(() => {
    if (restTime === null || restTime <= 0) return
    const id = setInterval(() => {
      setRestTime(t => {
        if (t === null || t <= 1) {
          if ('vibrate' in navigator) navigator.vibrate([200, 100, 200])
          return null
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [restTime])

  const startRest = useCallback((seconds: number) => {
    setRestTotal(seconds)
    setRestTime(seconds)
    if ('vibrate' in navigator) navigator.vibrate(50)
  }, [])

  const handleToggle = async (exIdx: number, setIdx: number) => {
    if (!session || !sessionId) return
    const ex = session.exercises[exIdx]
    const wasCompleted = ex.sets[setIdx].completed
    const updated = ex.sets.map((s, i) =>
      i === setIdx ? { ...s, completed: !s.completed, timestamp: Date.now() } : s
    )
    await updateSessionExercise(sessionId, exIdx, updated)

    if (!wasCompleted) {
      const day = program?.days.find(d => d.id === session.programDayId)
      const planEx = day?.exercises.find(e => e.exerciseId === ex.exerciseId)
      startRest(planEx?.restSeconds ?? settings?.defaultRestSeconds ?? 90)

      const allDone = updated.every(s => s.completed)
      if (allDone) {
        const nextIdx = session.exercises.findIndex((e, i) => i > exIdx && e.sets.some(s => !s.completed))
        if (nextIdx >= 0) {
          setTimeout(() => cardRefs.current[nextIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
        }
      }
    }
  }

  const handleWeightChange = async (exIdx: number, setIdx: number, delta: number) => {
    if (!session || !sessionId || !settings) return
    const ex = session.exercises[exIdx]
    const updated = ex.sets.map((s, i) =>
      i === setIdx ? { ...s, weight: Math.max(0, s.weight + delta * settings.weightStep) } : s
    )
    await updateSessionExercise(sessionId, exIdx, updated)
  }

  const handleWeightChangeAll = async (exIdx: number, delta: number) => {
    if (!session || !sessionId || !settings) return
    const ex = session.exercises[exIdx]
    const updated = ex.sets.map(s => ({ ...s, weight: Math.max(0, s.weight + delta * settings.weightStep) }))
    await updateSessionExercise(sessionId, exIdx, updated)
  }

  const handleRepsChange = async (exIdx: number, setIdx: number, delta: number) => {
    if (!session || !sessionId) return
    const ex = session.exercises[exIdx]
    const updated = ex.sets.map((s, i) =>
      i === setIdx ? { ...s, reps: Math.max(1, s.reps + delta) } : s
    )
    await updateSessionExercise(sessionId, exIdx, updated)
  }

  const handleApplySuggestion = async (exIdx: number, suggestedWeight: number) => {
    if (!session || !sessionId) return
    const ex = session.exercises[exIdx]
    const updated = ex.sets.map(s => ({ ...s, weight: suggestedWeight }))
    await updateSessionExercise(sessionId, exIdx, updated)
  }

  const handleFinish = async () => {
    if (sessionId) await completeSession(sessionId)
    onFinish()
  }

  const handleStartFromHere = async () => {
    if (!program) return
    const day = program.days[program.currentDayIndex]
    if (day.isRest) return
    const exs = await Promise.all(
      day.exercises.map(async planEx => {
        const ex = await db.exercises.get(planEx.exerciseId)
        const lastWeight = await getLastWeightForExercise(planEx.exerciseId)
        return {
          exerciseId: planEx.exerciseId,
          exerciseName: ex?.name ?? planEx.exerciseId,
          sets: Array.from({ length: planEx.sets }, () => ({
            weight: lastWeight, reps: planEx.targetReps, completed: false,
          })),
        }
      })
    )
    const id = await createSession(day.id, day.name, exs)
    onStart(id)
  }

  const completedSets = session?.exercises.reduce((a, ex) => a + ex.sets.filter(s => s.completed).length, 0) ?? 0
  const totalSets = session?.exercises.reduce((a, ex) => a + ex.sets.length, 0) ?? 0
  const elapsedMin = session ? Math.round((Date.now() - session.startedAt) / 60000) : 0

  if (!session) {
    const nextDay = program?.days[program?.currentDayIndex ?? 0]
    return (
      <div className="h-full flex flex-col items-center justify-center px-6 pb-safe" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <Dumbbell size={48} className="text-muted mb-4" />
        <h2 className="font-display font-bold text-snow text-xl mb-2 text-center">Aucune séance en cours</h2>
        {nextDay && !nextDay.isRest ? (
          <>
            <p className="text-muted text-sm font-body text-center mb-6">
              Prochaine : <span className="text-snow font-medium">{nextDay.name}</span>
            </p>
            <button onClick={handleStartFromHere} className="btn-primary w-full max-w-xs" style={{ height: 52 }}>
              Démarrer — {nextDay.name}
            </button>
          </>
        ) : (
          <p className="text-muted text-sm font-body text-center">Va sur Accueil pour démarrer une séance.</p>
        )}
      </div>
    )
  }

  const unit = settings?.unit ?? 'kg'
  const day = program?.days.find(d => d.id === session.programDayId)

  return (
    <div className="h-full flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>

      {/* Sticky header */}
      <div className="bg-surface border-b border-gym-border px-4 pt-4 pb-3 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="font-display font-bold text-snow text-xl leading-tight">{session.programDayName}</h1>
            <p className="text-muted text-xs font-body mt-0.5 font-tabular">
              {completedSets}/{totalSets} séries · {elapsedMin} min
            </p>
          </div>
          <button
            onClick={handleFinish}
            className="bg-charge text-void font-display font-bold text-sm px-5 py-2.5 rounded-xl active:scale-95 transition-transform shadow-charge-sm"
          >
            Terminer
          </button>
        </div>
        <div className="h-1 bg-gym-border rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-charge rounded-full"
            animate={{ width: totalSets > 0 ? `${(completedSets / totalSets) * 100}%` : '0%' }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Animated rest timer */}
      <AnimatePresence>
        {restTime !== null && (
          <CircleTimer seconds={restTime} total={restTotal} onSkip={() => setRestTime(null)} />
        )}
      </AnimatePresence>

      {/* Exercise list */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-safe px-4 pt-4 space-y-3">
        {session.exercises.map((sessionEx, exIdx) => {
          const exercise = exercises?.find(e => e.id === sessionEx.exerciseId)
          const planEx = day?.exercises.find(e => e.exerciseId === sessionEx.exerciseId)
          return (
            <ExerciseCard
              key={sessionEx.exerciseId}
              sessionEx={sessionEx}
              exIdx={exIdx}
              photoRef={exercise?.photoRef}
              secondaryMuscles={exercise?.secondaryMuscles}
              planEx={planEx ? { sets: planEx.sets, targetReps: planEx.targetReps, restSeconds: planEx.restSeconds } : undefined}
              unit={unit}
              suggestion={suggestions[sessionEx.exerciseId] ?? null}
              cardRef={el => { cardRefs.current[exIdx] = el }}
              onWeightChange={(setIdx, delta) => handleWeightChange(exIdx, setIdx, delta)}
              onWeightChangeAll={delta => handleWeightChangeAll(exIdx, delta)}
              onRepsChange={(setIdx, delta) => handleRepsChange(exIdx, setIdx, delta)}
              onToggle={setIdx => handleToggle(exIdx, setIdx)}
              onApplySuggestion={() => {
                const s = suggestions[sessionEx.exerciseId]
                if (s !== null && s !== undefined) handleApplySuggestion(exIdx, s)
              }}
            />
          )
        })}

        <motion.button
          onClick={handleFinish}
          className="w-full btn-primary text-base mt-2 mb-4"
          style={{ height: 52 }}
          whileTap={{ scale: 0.97 }}
        >
          Terminer la séance ✓
        </motion.button>
      </div>
    </div>
  )
}
