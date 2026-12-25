import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Sparkles } from 'lucide-react'
import { db } from '../db'
import { ACTIVITY_LABELS, GOAL_LABELS, computeGoals } from '../lib/nutrition'
import type { ActivityLevel, NutritionGoal, NutritionProfile, NutritionSettings } from '../types'

interface Props {
  open: boolean
  settings: NutritionSettings
  onClose: () => void
}

export default function GoalsEditor({ open, settings, onClose }: Props) {
  const [profile, setProfile] = useState<NutritionProfile>(settings.profile)
  const [goals, setGoals] = useState({ kcal: settings.kcal, protein: settings.protein, carbs: settings.carbs, fat: settings.fat })

  useEffect(() => {
    if (open) {
      setProfile(settings.profile)
      setGoals({ kcal: settings.kcal, protein: settings.protein, carbs: settings.carbs, fat: settings.fat })
    }
  }, [open, settings])

  const recalc = (p: NutritionProfile) => { setProfile(p); setGoals(computeGoals(p)) }
  const n = (s: string) => Math.max(0, Number(s) || 0)

  const save = async () => {
    await db.nutrition.put({ id: 'main', profile, ...goals })
    onClose()
  }

  const numField = (label: string, value: number, set: (v: number) => void, unit: string) => (
    <label className="block">
      <span className="text-[12px] text-muted">{label}</span>
      <div className="mt-1 flex items-center bg-surface-raised rounded-xl h-11 px-3">
        <input type="number" inputMode="decimal" value={value || ''} onChange={e => set(n(e.target.value))} className="flex-1 min-w-0 bg-transparent outline-none text-snow font-tabular" />
        <span className="text-[12px] text-muted ml-1">{unit}</span>
      </div>
    </label>
  )

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex flex-col justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60" onClick={onClose} />
          <motion.div
            className="relative bg-surface border-t border-gym-border rounded-t-3xl max-h-[92%] flex flex-col"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          >
            <div className="px-4 pt-3 pb-2 flex items-center justify-between">
              <div>
                <div className="mx-auto w-10 h-1 rounded-full bg-gym-border mb-3 absolute left-1/2 -translate-x-1/2 top-3" />
                <h2 className="font-display font-semibold text-lg text-snow mt-3">Mes objectifs</h2>
              </div>
              <button onClick={onClose} className="p-2 -mr-2 mt-3 text-muted" aria-label="Fermer"><X size={20} /></button>
            </div>

            <div className="overflow-y-auto px-4 pb-6">
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(s => (
                  <button key={s} onClick={() => recalc({ ...profile, sex: s })}
                    className={`h-11 rounded-xl text-sm border ${profile.sex === s ? 'border-charge/60 bg-charge-dim text-charge' : 'border-gym-border text-muted'}`}
                  >{s === 'male' ? 'Homme' : 'Femme'}</button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                {numField('Âge', profile.age, v => recalc({ ...profile, age: v }), 'ans')}
                {numField('Poids', profile.weightKg, v => recalc({ ...profile, weightKg: v }), 'kg')}
                {numField('Taille', profile.heightCm, v => recalc({ ...profile, heightCm: v }), 'cm')}
              </div>

              <p className="text-[12px] text-muted mt-5 mb-2">Activité</p>
              <div className="space-y-1.5">
                {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map(a => (
                  <button key={a} onClick={() => recalc({ ...profile, activity: a })}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border flex items-center justify-between ${profile.activity === a ? 'border-charge/60 bg-charge-dim' : 'border-gym-border'}`}
                  >
                    <span className={`text-sm ${profile.activity === a ? 'text-charge' : 'text-snow'}`}>{ACTIVITY_LABELS[a].label}</span>
                    <span className="text-[11px] text-muted">{ACTIVITY_LABELS[a].hint}</span>
                  </button>
                ))}
              </div>

              <p className="text-[12px] text-muted mt-5 mb-2">Objectif</p>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(GOAL_LABELS) as NutritionGoal[]).map(g => (
                  <button key={g} onClick={() => recalc({ ...profile, goal: g })}
                    className={`py-2.5 px-1 rounded-xl text-[12px] border leading-tight ${profile.goal === g ? 'border-charge/60 bg-charge-dim text-charge' : 'border-gym-border text-muted'}`}
                  >{GOAL_LABELS[g].label}</button>
                ))}
              </div>

              <div className="card mt-6 p-4">
                <div className="flex items-center gap-2 text-[12px] text-charge mb-3"><Sparkles size={14} /> Objectifs journaliers (modifiables)</div>
                <div className="grid grid-cols-2 gap-3">
                  {numField('Calories', goals.kcal, v => setGoals({ ...goals, kcal: v }), 'kcal')}
                  {numField('Protéines', goals.protein, v => setGoals({ ...goals, protein: v }), 'g')}
                  {numField('Glucides', goals.carbs, v => setGoals({ ...goals, carbs: v }), 'g')}
                  {numField('Lipides', goals.fat, v => setGoals({ ...goals, fat: v }), 'g')}
                </div>
                <p className="text-[11px] text-muted mt-3 leading-relaxed">
                  Calcul de base : formule de Mifflin-St Jeor, protéines à 1,9–2,1 g/kg, lipides à 27 % des calories.
                  Ce sont des repères, pas un avis médical.
                </p>
              </div>

              <button onClick={save} className="btn-primary w-full h-14 mt-5">Enregistrer</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
