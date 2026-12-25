import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowUp, ArrowDown, Plus, Minus, Trash2, ChevronRight, BedDouble, Search, X } from 'lucide-react'
import { db } from '../db/index'
import type { Exercise, MuscleGroup, PlanExercise, ProgramDay } from '../types'

const MUSCLES: MuscleGroup[] = [
  'Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Mollets', 'Pectoraux', 'Dorsaux',
  'Épaules', 'Biceps', 'Triceps', 'Abdominaux', 'Trapèzes', 'Avant-bras',
]

function shortId(): string {
  return crypto.randomUUID().slice(0, 8)
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function Stepper({ label, value, unit, step, min, onChange }: {
  label: string; value: number; unit?: string; step: number; min: number; onChange: (v: number) => void
}) {
  return (
    <div className="flex-1 min-w-0">
      <p className="text-muted text-[11px] font-body mb-1">{label}</p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(Math.max(min, value - step))} aria-label={`Moins ${label}`}
          className="w-8 h-8 rounded-lg bg-surface border border-gym-border flex items-center justify-center active:scale-90 transition-transform">
          <Minus size={12} className="text-muted" />
        </button>
        <span className="flex-1 text-center font-display font-bold text-snow text-sm font-tabular">
          {value}{unit}
        </span>
        <button onClick={() => onChange(value + step)} aria-label={`Plus ${label}`}
          className="w-8 h-8 rounded-lg bg-surface border border-gym-border flex items-center justify-center active:scale-90 transition-transform">
          <Plus size={12} className="text-muted" />
        </button>
      </div>
    </div>
  )
}

function ExercisePicker({ exercises, usedIds, onPick, onClose }: {
  exercises: Exercise[]; usedIds: Set<string>; onPick: (e: Exercise) => void; onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup>('Pectoraux')

  const q = query.trim().toLowerCase()
  const list = exercises
    .filter(e => !q || e.name.toLowerCase().includes(q) || e.primaryMuscle.toLowerCase().includes(q))
    .sort((a, b) => a.primaryMuscle.localeCompare(b.primaryMuscle) || a.name.localeCompare(b.name))

  const create = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const ex: Exercise = {
      id: `custom-${shortId()}`, name: trimmed, primaryMuscle: muscle, secondaryMuscles: [],
      defaultRestSeconds: 90, isCustom: true, createdAt: Date.now(),
    }
    await db.exercises.add(ex)
    onPick(ex)
  }

  return (
    <motion.div
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 320 }}
      className="absolute inset-0 z-10 bg-void flex flex-col"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-gym-border">
        <div className="flex-1 flex items-center gap-2 bg-surface rounded-xl border border-gym-border px-3 h-10">
          <Search size={14} className="text-muted" />
          <input
            value={query} onChange={e => setQuery(e.target.value)} placeholder="Chercher un exercice"
            className="flex-1 bg-transparent text-snow text-sm font-body outline-none placeholder:text-muted"
          />
        </div>
        <button onClick={onClose} aria-label="Fermer" className="w-10 h-10 flex items-center justify-center text-muted">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-safe">
        {creating ? (
          <div className="py-4 space-y-3">
            <p className="font-display font-semibold text-snow">Nouvel exercice</p>
            <input
              value={name} onChange={e => setName(e.target.value)} placeholder="Nom de l'exercice" autoFocus
              className="w-full h-11 rounded-xl bg-surface border border-gym-border px-3 text-snow text-sm font-body outline-none focus:border-charge"
            />
            <div className="flex flex-wrap gap-2">
              {MUSCLES.map(m => (
                <button key={m} onClick={() => setMuscle(m)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-display font-medium ${
                    muscle === m ? 'bg-charge-dim border-charge text-charge' : 'bg-surface-raised border-gym-border text-muted'
                  }`}>
                  {m}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setCreating(false)} className="btn-ghost flex-1" style={{ height: 48 }}>Annuler</button>
              <button onClick={create} disabled={!name.trim()} className="btn-primary flex-1 disabled:opacity-40" style={{ height: 48 }}>
                Créer et ajouter
              </button>
            </div>
          </div>
        ) : (
          <>
            <button onClick={() => { setCreating(true); setName(query) }}
              className="w-full flex items-center gap-2 my-3 p-3 rounded-xl border border-dashed border-charge/50 text-charge text-sm font-display font-semibold">
              <Plus size={16} /> Créer un exercice
            </button>
            {list.length === 0 && <p className="text-muted text-sm font-body text-center py-8">Aucun exercice trouvé.</p>}
            <div className="divide-y divide-gym-border">
              {list.map(e => {
                const used = usedIds.has(e.id)
                return (
                  <button key={e.id} disabled={used} onClick={() => onPick(e)}
                    className="w-full flex items-center justify-between py-3 text-left disabled:opacity-40">
                    <span>
                      <span className="block text-snow text-sm font-display font-medium">{e.name}</span>
                      <span className="block text-muted text-xs font-body">{e.primaryMuscle}{e.isCustom ? ' · perso' : ''}</span>
                    </span>
                    {used ? <span className="text-xs text-muted font-body">Déjà ajouté</span> : <Plus size={16} className="text-charge" />}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}

function DayEditor({ dayId, onBack }: { dayId: string; onBack: () => void }) {
  const program = useLiveQuery(() => db.program.get('main'))
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [])
  const [picking, setPicking] = useState(false)

  const day = program?.days.find(d => d.id === dayId)
  if (!program || !day) return null

  const nameOf = (id: string) => exercises.find(e => e.id === id)?.name ?? id

  const saveDay = (patch: Partial<ProgramDay>) =>
    db.program.put({ ...program, days: program.days.map(d => (d.id === dayId ? { ...d, ...patch } : d)) })

  const saveExercises = (list: PlanExercise[]) => saveDay({ exercises: list.map((e, i) => ({ ...e, order: i })) })

  const patchExercise = (i: number, patch: Partial<PlanExercise>) =>
    saveExercises(day.exercises.map((e, idx) => (idx === i ? { ...e, ...patch } : e)))

  const addExercise = (ex: Exercise) => {
    saveExercises([...day.exercises, {
      exerciseId: ex.id, order: day.exercises.length, sets: 3, targetReps: 10,
      restSeconds: ex.defaultRestSeconds, weightStep: 2.5,
    }])
    setPicking(false)
  }

  return (
    <div className="absolute inset-0 bg-void flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-gym-border">
        <button onClick={onBack} aria-label="Retour" className="w-9 h-9 -ml-2 flex items-center justify-center text-snow">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-display font-bold text-snow text-lg">Modifier le jour</h2>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-safe space-y-4">
        <div className="card p-4 space-y-3">
          <label className="block">
            <span className="text-muted text-xs font-body">Nom du jour</span>
            <input
              value={day.name} onChange={e => saveDay({ name: e.target.value })}
              className="mt-1 w-full h-11 rounded-xl bg-surface-raised border border-gym-border px-3 text-snow text-base font-display font-semibold outline-none focus:border-charge"
            />
          </label>
          <button
            onClick={() => saveDay({ isRest: !day.isRest })}
            className="w-full flex items-center justify-between py-1"
          >
            <span className="flex items-center gap-2 text-snow text-sm font-display font-medium">
              <BedDouble size={16} className="text-muted" /> Jour de repos
            </span>
            <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${day.isRest ? 'bg-charge' : 'bg-gym-border'}`}>
              <span className={`block w-5 h-5 rounded-full bg-void transition-transform ${day.isRest ? 'translate-x-5' : ''}`}
                style={{ background: day.isRest ? '#09090E' : '#7070A0' }} />
            </span>
          </button>
        </div>

        {!day.isRest && (
          <>
            {day.exercises.length === 0 && (
              <p className="text-muted text-sm font-body text-center py-4">Aucun exercice. Ajoutes-en un pour construire cette séance.</p>
            )}
            {day.exercises.map((pe, i) => (
              <div key={pe.exerciseId} className="card p-4">
                <div className="flex items-start justify-between mb-3">
                  <p className="font-display font-semibold text-snow text-base leading-tight pr-2">{nameOf(pe.exerciseId)}</p>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => saveExercises(move(day.exercises, i, i - 1))} disabled={i === 0} aria-label="Monter"
                      className="w-8 h-8 flex items-center justify-center text-muted disabled:opacity-25"><ArrowUp size={16} /></button>
                    <button onClick={() => saveExercises(move(day.exercises, i, i + 1))} disabled={i === day.exercises.length - 1} aria-label="Descendre"
                      className="w-8 h-8 flex items-center justify-center text-muted disabled:opacity-25"><ArrowDown size={16} /></button>
                    <button onClick={() => saveExercises(day.exercises.filter((_, idx) => idx !== i))} aria-label="Retirer"
                      className="w-8 h-8 flex items-center justify-center text-alert"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Stepper label="Séries" value={pe.sets} step={1} min={1} onChange={v => patchExercise(i, { sets: v })} />
                  <Stepper label="Reps" value={pe.targetReps} step={1} min={1} onChange={v => patchExercise(i, { targetReps: v })} />
                  <Stepper label="Repos" value={pe.restSeconds} unit="s" step={15} min={15} onChange={v => patchExercise(i, { restSeconds: v })} />
                </div>
              </div>
            ))}
            <button onClick={() => setPicking(true)} className="btn-primary w-full flex items-center justify-center gap-2" style={{ height: 52 }}>
              <Plus size={18} /> Ajouter un exercice
            </button>
          </>
        )}
        <div className="h-4" />
      </div>

      <AnimatePresence>
        {picking && (
          <ExercisePicker
            exercises={exercises}
            usedIds={new Set(day.exercises.map(e => e.exerciseId))}
            onPick={addExercise}
            onClose={() => setPicking(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ProgramEditor({ onClose }: { onClose: () => void }) {
  const program = useLiveQuery(() => db.program.get('main'))
  const [editingId, setEditingId] = useState<string | null>(null)

  if (!program) return null

  const currentId = program.days[program.currentDayIndex]?.id

  const saveDays = (days: ProgramDay[]) => {
    const idx = days.findIndex(d => d.id === currentId)
    return db.program.put({ ...program, days, currentDayIndex: idx >= 0 ? idx : 0 })
  }

  const addDay = async () => {
    const id = `day-${shortId()}`
    await saveDays([...program.days, { id, name: 'Nouveau jour', isRest: false, exercises: [] }])
    setEditingId(id)
  }

  const removeDay = (day: ProgramDay) => {
    if (program.days.length <= 1) return
    if (!window.confirm(`Supprimer « ${day.name} » ? Ton historique est conservé.`)) return
    saveDays(program.days.filter(d => d.id !== day.id))
  }

  return (
    <motion.div
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 32, stiffness: 320 }}
      className="fixed inset-0 z-[60] bg-void flex flex-col"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-gym-border">
        <button onClick={onClose} aria-label="Retour" className="w-9 h-9 -ml-2 flex items-center justify-center text-snow">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-display font-bold text-snow text-lg">Programme</h2>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-safe space-y-3">
        <p className="text-muted text-sm font-body">Le cycle se répète dans cet ordre. Chaque jour peut être une séance ou un repos.</p>
        {program.days.map((day, i) => (
          <div key={day.id} className="card flex items-center">
            <button onClick={() => setEditingId(day.id)} className="flex-1 flex items-center justify-between p-4 text-left min-w-0">
              <span className="min-w-0">
                <span className="block font-display font-semibold text-snow truncate">{day.name}</span>
                <span className="block text-muted text-xs font-body">
                  {day.isRest ? 'Repos' : `${day.exercises.length} exercice${day.exercises.length > 1 ? 's' : ''}`}
                  {day.id === currentId && ' · prochain'}
                </span>
              </span>
              <ChevronRight size={16} className="text-muted flex-shrink-0 ml-2" />
            </button>
            <div className="flex flex-col pr-2 border-l border-gym-border">
              <button onClick={() => saveDays(move(program.days, i, i - 1))} disabled={i === 0} aria-label="Monter le jour"
                className="w-9 h-8 flex items-center justify-center text-muted disabled:opacity-25"><ArrowUp size={15} /></button>
              <button onClick={() => saveDays(move(program.days, i, i + 1))} disabled={i === program.days.length - 1} aria-label="Descendre le jour"
                className="w-9 h-8 flex items-center justify-center text-muted disabled:opacity-25"><ArrowDown size={15} /></button>
            </div>
            <button onClick={() => removeDay(day)} disabled={program.days.length <= 1} aria-label="Supprimer le jour"
              className="w-11 self-stretch flex items-center justify-center text-alert border-l border-gym-border disabled:opacity-25">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button onClick={addDay} className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl border border-dashed border-charge/50 text-charge font-display font-semibold text-sm">
          <Plus size={16} /> Ajouter un jour
        </button>
        <div className="h-4" />
      </div>

      <AnimatePresence>
        {editingId && (
          <motion.div
            key="day" className="absolute inset-0 z-20"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          >
            <DayEditor dayId={editingId} onBack={() => setEditingId(null)} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
