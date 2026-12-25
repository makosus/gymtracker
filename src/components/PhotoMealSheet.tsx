import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, Images, Minus, Plus, RefreshCw, Search, Sparkles, Trash2, X } from 'lucide-react'
import { db } from '../db'
import ApiKeyForm from './ApiKeyForm'
import NutrientPanel from './NutrientPanel'
import { loadFoods, searchFoods, type Food } from '../lib/foodDb'
import { MEALS, portion, sumEntries } from '../lib/nutrition'
import { PHOTO_ERRORS, PhotoError, analyzeMeal, preparePhoto, useHasApiKey, type MealItem } from '../lib/photoAi'
import { IDX } from '../data/nutrients'
import type { MealId } from '../types'

interface Props {
  open: boolean
  date: string
  meal: MealId
  onMealChange: (m: MealId) => void
  onClose: () => void
}

type Step = 'pick' | 'analyzing' | 'review'

/** Pas des boutons − et +, adapté à la quantité. */
const gramStep = (g: number) => (g < 30 ? 5 : g < 150 ? 10 : 25)

export default function PhotoMealSheet({ open, date, meal, onMealChange, onClose }: Props) {
  const hasKey = useHasApiKey()
  const [changingKey, setChangingKey] = useState(false)
  const [step, setStep] = useState<Step>('pick')
  const [photo, setPhoto] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [title, setTitle] = useState('')
  const [items, setItems] = useState<MealItem[]>([])
  const [error, setError] = useState<PhotoError | null>(null)
  /** Recherche ouverte : id de l'aliment à remplacer, ou 'new' pour un ajout. */
  const [searching, setSearching] = useState<string | null>(null)
  const request = useRef<AbortController | null>(null)
  /** Évite un double ajout si on touche le bouton pendant la fermeture. */
  const saved = useRef(false)

  useEffect(() => {
    if (open) { saved.current = false; return }
    request.current?.abort()
    setStep('pick'); setPhoto(null); setNote(''); setItems([]); setError(null); setSearching(null); setChangingKey(false)
  }, [open])

  const totals = useMemo(() => sumEntries(items.map(i => ({ n: portion(i.per100, i.grams) }))), [items])

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    try {
      setPhoto(await preparePhoto(file))
      setStep('pick')
    } catch (err) {
      setError(err as PhotoError)
    }
  }

  const analyze = async () => {
    if (!photo) return
    const ctrl = new AbortController()
    request.current = ctrl
    setError(null)
    setStep('analyzing')
    try {
      const res = await analyzeMeal(photo, note, ctrl.signal)
      if (ctrl.signal.aborted) return
      setTitle(res.title)
      setItems(res.items)
      setStep('review')
    } catch (err) {
      if (ctrl.signal.aborted) return
      setError(err instanceof PhotoError ? err : new PhotoError('failed'))
      setStep('pick')
    }
  }

  const cancel = () => { request.current?.abort(); setStep('pick') }

  const setGrams = (id: string, grams: number) =>
    setItems(list => list.map(i => (i.id === id ? { ...i, grams: Math.min(3000, Math.max(0, Math.round(grams))) } : i)))

  const chooseFood = (food: Food) => {
    const base = { name: food.name, per100: food.per100, source: food.name, hidden: false, unsure: false }
    setItems(list => searching === 'new'
      ? [...list, { id: crypto.randomUUID(), grams: 100, ...base }]
      : list.map(i => (i.id === searching ? { ...i, ...base } : i)))
    setSearching(null)
  }

  const valid = items.filter(i => i.grams > 0)

  const save = async () => {
    if (saved.current) return
    saved.current = true
    const now = Date.now()
    await db.foodLog.bulkAdd(valid.map((i, k) => ({
      id: crypto.randomUUID(), date, meal, name: i.name, grams: i.grams, n: portion(i.per100, i.grams), addedAt: now + k,
    })))
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex flex-col justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60" onClick={step === 'review' ? undefined : onClose} />
          <motion.div
            role="dialog" aria-modal="true" aria-label="Photo du repas"
            className="relative bg-surface border-t border-gym-border rounded-t-3xl h-[92%] flex flex-col"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          >
            <div className="px-4 pt-3 pb-2 flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg text-snow">{step === 'review' ? 'Vérifie ton repas' : 'Photo du repas'}</h2>
              <button onClick={onClose} className="p-2 -mr-2 text-muted" aria-label="Fermer"><X size={20} /></button>
            </div>

            {!hasKey || changingKey ? (
              <div className="flex-1 overflow-y-auto px-4 pb-8">
                <p className="text-[14px] leading-relaxed text-snow font-body mb-4">
                  C’est l’IA Claude qui reconnaît les aliments. Il te faut une clé personnelle, à installer une seule fois.
                </p>
                <ApiKeyForm onSaved={() => setChangingKey(false)} />
              </div>
            ) : searching ? (
              <FoodPicker onPick={chooseFood} onBack={() => setSearching(null)} />
            ) : step === 'review' ? (
              <>
                <div className="flex-1 overflow-y-auto px-4 pb-4">
                  <div className="flex items-center gap-4">
                    {photo && <img src={photo} alt="" className="w-20 h-20 rounded-2xl object-cover shrink-0" />}
                    <div className="min-w-0">
                      <p className="text-[14px] text-muted font-body truncate">{title}</p>
                      <p className="font-display font-bold text-3xl text-snow font-tabular leading-tight">
                        {Math.round(totals[IDX.kcal])} <span className="text-base font-medium text-muted">kcal</span>
                      </p>
                      <p className="text-[13px] font-tabular mt-0.5 flex gap-3">
                        <span style={{ color: '#39FF14' }}>P {Math.round(totals[IDX.protein])} g</span>
                        <span style={{ color: '#4DA3FF' }}>G {Math.round(totals[IDX.carbs])} g</span>
                        <span style={{ color: '#FFB347' }}>L {Math.round(totals[IDX.fat])} g</span>
                      </p>
                    </div>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-8 text-center text-[14px] text-muted">Aucun aliment trouvé sur cette photo. Reprends-la de plus près ou ajoute les aliments toi-même.</p>
                  ) : (
                    <p className="mt-4 text-[13px] leading-relaxed text-muted">
                      Ce sont des estimations. Corrige surtout les poids, l’huile et les sauces : c’est là que les photos se trompent le plus.
                    </p>
                  )}

                  <ul className="mt-2">
                    {items.map(i => (
                      <li key={i.id} className="py-3 border-b border-gym-border/50">
                        <div className="flex items-start gap-2">
                          <button onClick={() => setSearching(i.id)} className="flex-1 min-w-0 text-left" aria-label={`Changer l’aliment : ${i.name}`}>
                            <span className="block text-[15px] text-snow font-body leading-snug">{i.name}</span>
                            <span className="block text-[12px] text-muted mt-0.5 leading-snug">
                              {i.source === null ? 'Calories et macros estimées, sans vitamines ni minéraux' : i.source !== i.name ? i.source : 'Table Ciqual'}
                            </span>
                            {(i.hidden || i.unsure) && (
                              <span className="block text-[12px] text-warm mt-0.5">{i.hidden ? 'Supposé, pas visible sur la photo' : 'À vérifier'}</span>
                            )}
                          </button>
                          <button onClick={() => setItems(l => l.filter(x => x.id !== i.id))} className="p-2 -mr-2 -mt-1 text-muted active:text-alert" aria-label={`Retirer ${i.name}`}><Trash2 size={16} /></button>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setGrams(i.id, i.grams - gramStep(i.grams))} className="w-10 h-10 rounded-full bg-surface-raised flex items-center justify-center text-snow active:scale-95" aria-label={`Moins de ${i.name}`}><Minus size={16} /></button>
                            <input
                              type="number" inputMode="numeric" value={i.grams || ''} onChange={e => setGrams(i.id, Number(e.target.value))}
                              className="w-14 bg-transparent text-right text-base font-display font-semibold text-snow font-tabular outline-none"
                              aria-label={`Grammes de ${i.name}`}
                            />
                            <span className="text-muted text-[13px] mr-1">g</span>
                            <button onClick={() => setGrams(i.id, i.grams + gramStep(i.grams))} className="w-10 h-10 rounded-full bg-surface-raised flex items-center justify-center text-snow active:scale-95" aria-label={`Plus de ${i.name}`}><Plus size={16} /></button>
                          </div>
                          <span className="text-[14px] text-snow font-tabular">{Math.round((i.per100[IDX.kcal] * i.grams) / 100)} kcal</span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button onClick={() => setSearching('new')} className="h-11 rounded-xl border border-gym-border text-[13px] text-snow flex items-center justify-center gap-2 active:bg-surface-raised">
                      <Plus size={15} /> Ajouter un oubli
                    </button>
                    <button onClick={() => setStep('pick')} className="h-11 rounded-xl border border-gym-border text-[13px] text-snow flex items-center justify-center gap-2 active:bg-surface-raised">
                      <RefreshCw size={14} /> Refaire l’analyse
                    </button>
                  </div>

                  {items.length > 0 && <div className="card px-4 mt-4"><NutrientPanel values={totals} /></div>}
                </div>

                <div className="px-4 pt-3 border-t border-gym-border" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
                  <MealChips meal={meal} onChange={onMealChange} />
                  <button onClick={save} disabled={!valid.length} className="btn-primary w-full h-14 mt-3 text-base disabled:opacity-40">
                    Ajouter au journal
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto px-4 pb-8">
                <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden bg-surface-raised">
                  {photo ? (
                    <img src={photo} alt="Ton repas" className="w-full h-full object-cover" />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center px-8">
                      <Camera size={34} className="text-charge" />
                      <p className="mt-3 text-[14px] leading-relaxed text-muted font-body">
                        Cadre toute l’assiette, un peu de biais. Laisse un couvert visible : il aide à estimer les quantités.
                      </p>
                    </div>
                  )}
                  {step === 'analyzing' && (
                    <div className="absolute inset-0 bg-void/55 flex items-end">
                      <motion.div
                        className="absolute inset-x-0 h-0.5 bg-charge shadow-[0_0_18px_#39FF14]"
                        initial={{ top: '0%' }} animate={{ top: ['0%', '100%', '0%'] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                      />
                      <p role="status" className="w-full p-4 text-center font-display font-semibold text-snow">Analyse du repas…</p>
                    </div>
                  )}
                </div>

                {error && <p role="alert" className="mt-3 text-[14px] text-alert">{error.message}</p>}
                {error?.code === 'key' && (
                  <button onClick={() => { setChangingKey(true); setError(null) }} className="mt-1 text-[13px] text-snow underline underline-offset-2">Changer la clé</button>
                )}

                {step === 'analyzing' ? (
                  <button onClick={cancel} className="btn-ghost w-full h-12 mt-4">Annuler</button>
                ) : photo ? (
                  <>
                    <label className="block mt-4">
                      <span className="text-[13px] text-muted">Une précision ? (facultatif)</span>
                      <input
                        value={note} onChange={e => setNote(e.target.value)} maxLength={300} placeholder="Cuit à l’huile d’olive, 200 g de riz…"
                        className="mt-1 w-full h-12 rounded-xl bg-surface-raised px-3 text-snow text-base outline-none placeholder:text-muted/70"
                      />
                    </label>
                    <button onClick={analyze} className="btn-primary w-full h-14 mt-4 text-base flex items-center justify-center gap-2"><Sparkles size={18} /> Analyser</button>
                    <div className="mt-2 grid grid-cols-2 gap-2"><PhotoInputs onChange={pickFile} /></div>
                  </>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-2"><PhotoInputs onChange={pickFile} main /></div>
                )}

                <p className="mt-5 text-[12px] leading-relaxed text-muted">
                  La photo est envoyée à Anthropic pour l’analyse, sans ta position. Anthropic peut la conserver 30 jours ; l’app, elle, ne la garde pas.
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function PhotoInputs({ onChange, main = false }: { onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; main?: boolean }) {
  const cls = 'h-14 rounded-xl flex items-center justify-center gap-2 text-[14px] font-display font-semibold cursor-pointer active:scale-[0.98] transition-transform focus-within:ring-2 focus-within:ring-snow'
  return (
    <>
      <label className={`${cls} ${main ? 'bg-charge text-void' : 'border border-gym-border text-snow'}`}>
        <Camera size={17} /> {main ? 'Appareil photo' : 'Reprendre'}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={onChange} />
      </label>
      <label className={`${cls} border border-gym-border text-snow`}>
        <Images size={17} /> Galerie
        <input type="file" accept="image/*" className="sr-only" onChange={onChange} />
      </label>
    </>
  )
}

function MealChips({ meal, onChange }: { meal: MealId; onChange: (m: MealId) => void }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
      {MEALS.map(m => (
        <button
          key={m.id} onClick={() => onChange(m.id)} aria-pressed={meal === m.id}
          className={`shrink-0 px-3 py-1.5 rounded-full text-[13px] font-body border transition-colors ${
            meal === m.id ? 'bg-charge-dim border-charge/50 text-charge' : 'border-gym-border text-muted'
          }`}
        >{m.label}</button>
      ))}
    </div>
  )
}

function FoodPicker({ onPick, onBack }: { onPick: (f: Food) => void; onBack: () => void }) {
  const [query, setQuery] = useState('')
  const [foods, setFoods] = useState<Map<string, Food> | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { loadFoods().then(setFoods).catch(() => setFailed(true)) }, [])
  const results = useMemo(() => (foods && query.trim().length >= 2 ? searchFoods(foods, query.trim(), 40) : []), [foods, query])
  return (
    <>
      <div className="px-4 pb-3">
        <button onClick={onBack} className="text-[13px] text-muted mb-3">← Retour au repas</button>
        <div className="flex items-center gap-2 bg-surface-raised rounded-2xl px-3 h-12">
          <Search size={18} className="text-muted shrink-0" />
          <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Huile d’olive, riz, sauce…" aria-label="Chercher un aliment"
            className="flex-1 bg-transparent outline-none text-snow placeholder:text-muted font-body text-base min-w-0" />
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto px-4 pb-6">
        {results.map(f => (
          <li key={f.id}>
            <button onClick={() => onPick(f)} className="w-full text-left py-3 border-b border-gym-border/50 flex items-center gap-3 active:bg-surface-raised/60">
              <span className="flex-1 min-w-0 text-[14px] text-snow font-body leading-snug line-clamp-2">{f.name}</span>
              <span className="text-[13px] font-tabular text-snow shrink-0">{Math.round(f.per100[IDX.kcal])} <span className="text-[11px] text-muted">kcal/100 g</span></span>
            </button>
          </li>
        ))}
        {(failed || (foods && query.trim().length >= 2 && results.length === 0)) && (
          <li className="py-6 text-center text-muted text-sm">{failed ? PHOTO_ERRORS.offline : `Rien pour « ${query} ».`}</li>
        )}
      </ul>
    </>
  )
}
