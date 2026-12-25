import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Plus, Trash2, Target, Copy, Camera } from 'lucide-react'
import { db } from '../db'
import MacroRing from '../components/MacroRing'
import NutrientPanel from '../components/NutrientPanel'
import FoodSearchSheet from '../components/FoodSearchSheet'
import PhotoMealSheet from '../components/PhotoMealSheet'
import GoalsEditor from '../components/GoalsEditor'
import { IDX, fmt } from '../data/nutrients'
import {
  DEFAULT_PROFILE, MEALS, computeGoals, dateKey, formatDateLabel, shiftDate, sumEntries,
} from '../lib/nutrition'
import type { MealId, NutritionSettings } from '../types'

const FALLBACK: NutritionSettings = { id: 'main', profile: DEFAULT_PROFILE, ...computeGoals(DEFAULT_PROFILE) }

/** Repas proposé d'office selon l'heure. */
const mealNow = (): MealId => {
  const h = new Date().getHours()
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner'
}

export default function Nutrition() {
  const [date, setDate] = useState(dateKey())
  const [meal, setMeal] = useState<MealId>('lunch')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [goalsOpen, setGoalsOpen] = useState(false)

  const settings = useLiveQuery(() => db.nutrition.get('main'), [], FALLBACK)
  const entries = useLiveQuery(() => db.foodLog.where('date').equals(date).sortBy('addedAt'), [date], [])
  const week = useLiveQuery(async () => {
    const days = Array.from({ length: 7 }, (_, i) => shiftDate(date, i - 6))
    const rows = await db.foodLog.where('date').anyOf(days).toArray()
    return days.map(d => ({ d, kcal: rows.filter(r => r.date === d).reduce((s, r) => s + (r.n[IDX.kcal] ?? 0), 0) }))
  }, [date], [] as { d: string; kcal: number }[])

  const totals = useMemo(() => sumEntries(entries ?? []), [entries])
  const s = settings ?? FALLBACK
  const isToday = date === dateKey()

  const openAdd = (m: MealId) => { setMeal(m); setSheetOpen(true) }

  const openPhoto = () => { setMeal(mealNow()); setPhotoOpen(true) }

  const copyYesterday = async () => {
    const prev = await db.foodLog.where('date').equals(shiftDate(date, -1)).toArray()
    if (!prev.length) return
    await db.foodLog.bulkAdd(prev.map(e => ({ ...e, id: crypto.randomUUID(), date, addedAt: Date.now() })))
  }

  const maxWeek = Math.max(s.kcal, ...(week ?? []).map(w => w.kcal), 1)

  return (
    <div className="h-full overflow-y-auto pb-6">
      <header className="px-4 pt-[max(env(safe-area-inset-top),16px)] pb-3 flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-snow">Nutrition</h1>
        </div>
        <button onClick={() => setGoalsOpen(true)} className="flex items-center gap-1.5 h-9 px-3 rounded-full border border-gym-border text-[13px] text-muted active:bg-surface-raised">
          <Target size={14} /> Objectifs
        </button>
      </header>

      {/* Navigation par jour */}
      <div className="px-4 flex items-center justify-between">
        <button onClick={() => setDate(shiftDate(date, -1))} className="p-2 -ml-2 text-muted active:text-snow" aria-label="Jour précédent"><ChevronLeft size={22} /></button>
        <button onClick={() => setDate(dateKey())} className="font-display font-medium text-snow capitalize">{formatDateLabel(date)}</button>
        <button onClick={() => setDate(shiftDate(date, 1))} disabled={isToday} className="p-2 -mr-2 text-muted disabled:opacity-25" aria-label="Jour suivant"><ChevronRight size={22} /></button>
      </div>

      <div className="px-4 mt-3">
        <MacroRing
          kcal={totals[IDX.kcal]} kcalGoal={s.kcal}
          protein={totals[IDX.protein]} proteinGoal={s.protein}
          carbs={totals[IDX.carbs]} carbsGoal={s.carbs}
          fat={totals[IDX.fat]} fatGoal={s.fat}
        />
      </div>

      <div className="px-4 mt-3">
        <button onClick={openPhoto} className="btn-primary w-full h-14 text-base flex items-center justify-center gap-2.5">
          <Camera size={20} /> Photographier mon repas
        </button>
      </div>

      {/* Repas */}
      <div className="px-4 mt-4 space-y-3">
        {MEALS.map(m => {
          const items = (entries ?? []).filter(e => e.meal === m.id)
          const kcal = items.reduce((a, e) => a + (e.n[IDX.kcal] ?? 0), 0)
          return (
            <section key={m.id} className="card overflow-hidden">
              <div className="flex items-center justify-between px-4 pt-3 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg" aria-hidden>{m.emoji}</span>
                  <h2 className="font-display font-semibold text-snow text-[15px]">{m.label}</h2>
                </div>
                <div className="flex items-center gap-3">
                  {items.length > 0 && <span className="text-[13px] text-muted font-tabular">{Math.round(kcal)} kcal</span>}
                  <button onClick={() => openAdd(m.id)} className="w-8 h-8 rounded-full bg-charge-dim text-charge flex items-center justify-center active:scale-90 transition-transform" aria-label={`Ajouter : ${m.label}`}>
                    <Plus size={18} />
                  </button>
                </div>
              </div>
              {items.length > 0 ? (
                <ul className="px-4 pb-1">
                  {items.map(e => (
                    <li key={e.id} className="py-2.5 border-t border-gym-border/50 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] text-snow font-body truncate">{e.name}</div>
                        <div className="text-[11px] text-muted font-tabular mt-0.5">
                          {Math.round(e.grams)} g · P {fmt(e.n[IDX.protein], 0)} · G {fmt(e.n[IDX.carbs], 0)} · L {fmt(e.n[IDX.fat], 0)}
                        </div>
                      </div>
                      <span className="text-[13px] text-snow font-tabular">{Math.round(e.n[IDX.kcal])}</span>
                      <button onClick={() => db.foodLog.delete(e.id)} className="p-1.5 -mr-1.5 text-muted active:text-alert" aria-label={`Supprimer ${e.name}`}>
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <button onClick={() => openAdd(m.id)} className="w-full px-4 pb-3 pt-0.5 text-left text-[13px] text-muted">Rien pour l'instant</button>
              )}
            </section>
          )
        })}
      </div>

      {(entries?.length ?? 0) === 0 && (
        <div className="px-4 mt-3">
          <button onClick={copyYesterday} className="w-full h-11 rounded-xl border border-dashed border-gym-border text-[13px] text-muted flex items-center justify-center gap-2 active:bg-surface-raised">
            <Copy size={14} /> Copier la journée d'hier
          </button>
        </div>
      )}

      {/* Micronutriments */}
      {(entries?.length ?? 0) > 0 && (
        <div className="px-4 mt-5">
          <div className="card px-4">
            <div className="pt-4 pb-1">
              <h2 className="font-display font-semibold text-snow">Micronutriments du jour</h2>
              <p className="text-[11px] text-muted mt-0.5">Par rapport aux repères journaliers adultes (ANSES / UE).</p>
            </div>
            <NutrientPanel values={totals} />
          </div>
        </div>
      )}

      {/* 7 derniers jours */}
      {(week ?? []).some(w => w.kcal > 0) && (
        <div className="px-4 mt-5">
          <div className="card p-4">
            <h2 className="font-display font-semibold text-snow text-[15px]">7 derniers jours</h2>
            <div className="mt-4 flex items-end justify-between gap-2 h-24">
              {(week ?? []).map(w => {
                const h = Math.max(3, (w.kcal / maxWeek) * 100)
                const [y, m, d] = w.d.split('-').map(Number)
                const label = new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'narrow' })
                const active = w.d === date
                return (
                  <button key={w.d} onClick={() => setDate(w.d)} className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full" aria-label={`${formatDateLabel(w.d)} : ${Math.round(w.kcal)} kcal`}>
                    <div className="w-full rounded-md" style={{ height: `${h}%`, background: active ? '#39FF14' : w.kcal ? '#2A2A3A' : '#1C1C28' }} />
                    <span className={`text-[10px] ${active ? 'text-charge' : 'text-muted'}`}>{label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <p className="px-6 mt-6 text-[10.5px] leading-relaxed text-muted text-center">
        Source : ANSES Ciqual 2020 (CC-BY 4.0) et Open Food Facts. Valeurs indicatives, ce n'est pas un avis médical.
      </p>

      <FoodSearchSheet open={sheetOpen} date={date} meal={meal} onMealChange={setMeal} onClose={() => setSheetOpen(false)} />
      <PhotoMealSheet open={photoOpen} date={date} meal={meal} onMealChange={setMeal} onClose={() => setPhotoOpen(false)} />
      <GoalsEditor open={goalsOpen} settings={s} onClose={() => setGoalsOpen(false)} />
    </div>
  )
}
