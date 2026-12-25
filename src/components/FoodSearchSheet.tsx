import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLiveQuery } from 'dexie-react-hooks'
import { Search, X, Plus, Minus, Globe, Loader2, Check, PencilLine } from 'lucide-react'
import { db } from '../db'
import { loadFoods, searchFoods, searchOpenFoodFacts, type Food, type OffResult } from '../lib/foodDb'
import { addFoodEntry, MEALS, portion } from '../lib/nutrition'
import { IDX, N_LEN, fmt } from '../data/nutrients'
import type { MealId } from '../types'

interface Props {
  open: boolean
  date: string
  meal: MealId
  onMealChange: (m: MealId) => void
  onClose: () => void
}

interface FoodPick {
  id: string
  name: string
  sub?: string
  per100: number[]
}

const GRAM_CHIPS = [30, 50, 100, 150, 200, 250]

export default function FoodSearchSheet({ open, date, meal, onMealChange, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [foods, setFoods] = useState<Map<string, Food> | null>(null)
  const [picked, setPicked] = useState<FoodPick | null>(null)
  const [grams, setGrams] = useState(100)
  const [online, setOnline] = useState<OffResult[] | null>(null)
  const [onlineState, setOnlineState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [creating, setCreating] = useState(false)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const customFoods = useLiveQuery(() => db.customFoods.toArray(), [], [])
  const recents = useLiveQuery(async () => {
    const rows = await db.foodLog.orderBy('addedAt').reverse().limit(80).toArray()
    const seen = new Set<string>()
    const out: FoodPick[] = []
    for (const r of rows) {
      if (seen.has(r.name) || r.grams <= 0) continue
      seen.add(r.name)
      out.push({ id: `recent-${r.id}`, name: r.name, sub: `${Math.round(r.grams)} g la dernière fois`, per100: r.n.map(x => (x * 100) / r.grams) })
      if (out.length >= 12) break
    }
    return out
  }, [], [] as FoodPick[])

  useEffect(() => {
    if (!open) return
    loadFoods().then(setFoods).catch(() => setFoods(new Map()))
  }, [open])

  useEffect(() => {
    if (!open) {
      setQuery(''); setPicked(null); setOnline(null); setOnlineState('idle'); setCreating(false); setGrams(100)
    }
  }, [open])

  useEffect(() => { setOnline(null); setOnlineState('idle') }, [query])

  const results = useMemo<FoodPick[]>(() => {
    if (!foods || query.trim().length < 2) return []
    const q = query.trim()
    const mine = (customFoods ?? [])
      .filter(c => c.name.toLowerCase().includes(q.toLowerCase()))
      .map<FoodPick>(c => ({ id: c.id, name: c.name, sub: 'Mon aliment', per100: c.per100 }))
    const ciqual = searchFoods(foods, q, 40).map<FoodPick>(f => ({ id: f.id, name: f.name, sub: f.group, per100: f.per100 }))
    return [...mine, ...ciqual]
  }, [foods, query, customFoods])

  const preview = useMemo(() => (picked ? portion(picked.per100, grams) : null), [picked, grams])

  const choose = (p: FoodPick) => { setPicked(p); setGrams(100) }

  const searchOnline = async () => {
    setOnlineState('loading')
    try {
      setOnline(await searchOpenFoodFacts(query.trim()))
      setOnlineState('idle')
    } catch {
      setOnlineState('error')
    }
  }

  const confirm = async () => {
    if (!picked || !preview || grams <= 0) return
    await addFoodEntry({ date, meal, name: picked.name, grams, n: preview })
    setJustAdded(picked.name)
    setPicked(null)
    setQuery('')
    window.setTimeout(() => setJustAdded(null), 2200)
    inputRef.current?.focus()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex flex-col justify-end"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60" onClick={onClose} />
          <motion.div
            className="relative bg-surface border-t border-gym-border rounded-t-3xl h-[88%] flex flex-col"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          >
            {/* En-tête */}
            <div className="px-4 pt-3 pb-2">
              <div className="mx-auto w-10 h-1 rounded-full bg-gym-border mb-3" />
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-lg text-snow">Ajouter un aliment</h2>
                <button onClick={onClose} className="p-2 -mr-2 text-muted" aria-label="Fermer"><X size={20} /></button>
              </div>
              <div className="flex gap-1.5 mt-3 overflow-x-auto no-scrollbar">
                {MEALS.map(m => (
                  <button
                    key={m.id} onClick={() => onMealChange(m.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[13px] font-body border transition-colors ${
                      meal === m.id ? 'bg-charge-dim border-charge/50 text-charge' : 'border-gym-border text-muted'
                    }`}
                  >{m.label}</button>
                ))}
              </div>
            </div>

            {picked && preview ? (
              <div className="flex-1 overflow-y-auto px-4 pb-6">
                <button onClick={() => setPicked(null)} className="text-[13px] text-muted mb-3">← Retour aux résultats</button>
                <h3 className="font-display font-semibold text-snow text-lg leading-snug">{picked.name}</h3>
                {picked.sub && <p className="text-[12px] text-muted mt-0.5">{picked.sub}</p>}

                <div className="mt-5 flex items-center justify-center gap-4">
                  <button onClick={() => setGrams(g => Math.max(5, g - 10))} className="w-11 h-11 rounded-full bg-surface-raised flex items-center justify-center text-snow active:scale-95" aria-label="Moins"><Minus size={18} /></button>
                  <div className="flex items-baseline gap-1">
                    <input
                      type="number" inputMode="decimal" value={grams || ''}
                      onChange={e => setGrams(Math.max(0, Number(e.target.value)))}
                      className="w-24 bg-transparent text-center font-display font-bold text-4xl text-snow font-tabular outline-none"
                      aria-label="Quantité en grammes"
                    />
                    <span className="text-muted font-body">g</span>
                  </div>
                  <button onClick={() => setGrams(g => g + 10)} className="w-11 h-11 rounded-full bg-surface-raised flex items-center justify-center text-snow active:scale-95" aria-label="Plus"><Plus size={18} /></button>
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {GRAM_CHIPS.map(g => (
                    <button key={g} onClick={() => setGrams(g)}
                      className={`px-3 py-1.5 rounded-full text-[13px] font-tabular border ${grams === g ? 'border-charge/60 text-charge bg-charge-dim' : 'border-gym-border text-muted'}`}
                    >{g} g</button>
                  ))}
                </div>

                <div className="card mt-6 p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display font-bold text-3xl text-snow font-tabular">{Math.round(preview[IDX.kcal])}</span>
                    <span className="text-muted text-sm">kcal</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mt-4 text-center">
                    {[
                      ['Protéines', preview[IDX.protein], '#39FF14'],
                      ['Glucides', preview[IDX.carbs], '#4DA3FF'],
                      ['Lipides', preview[IDX.fat], '#FFB347'],
                    ].map(([l, v, c]) => (
                      <div key={l as string}>
                        <div className="font-display font-semibold text-lg font-tabular" style={{ color: c as string }}>{fmt(v as number, 1)} g</div>
                        <div className="text-[11px] text-muted">{l}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <button onClick={confirm} disabled={grams <= 0} className="btn-primary w-full h-14 mt-6 text-base disabled:opacity-40">
                  Ajouter : {MEALS.find(m => m.id === meal)!.label.toLowerCase()}
                </button>
              </div>
            ) : creating ? (
              <CustomFoodForm
                initialName={query}
                onCancel={() => setCreating(false)}
                onCreated={p => { setCreating(false); choose(p) }}
              />
            ) : (
              <>
                <div className="px-4 pb-3">
                  <div className="flex items-center gap-2 bg-surface-raised rounded-2xl px-3 h-12">
                    <Search size={18} className="text-muted shrink-0" />
                    <input
                      ref={inputRef} autoFocus value={query} onChange={e => setQuery(e.target.value)}
                      placeholder="Poulet, riz, pomme, yaourt…"
                      className="flex-1 bg-transparent outline-none text-snow placeholder:text-muted font-body text-base min-w-0"
                    />
                    {query && <button onClick={() => setQuery('')} className="text-muted" aria-label="Effacer"><X size={16} /></button>}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 pb-6">
                  {justAdded && (
                    <div className="mb-3 flex items-center gap-2 text-[13px] text-charge bg-charge-dim rounded-xl px-3 py-2">
                      <Check size={15} /> {justAdded} ajouté
                    </div>
                  )}

                  {!foods && query.length >= 2 && (
                    <div className="py-10 flex justify-center text-muted"><Loader2 className="animate-spin" size={22} /></div>
                  )}

                  {query.trim().length < 2 && (recents?.length ?? 0) > 0 && (
                    <>
                      <p className="text-[12px] text-muted mb-1.5 font-body">Récents</p>
                      <ul>{recents!.map(p => <ResultRow key={p.id} p={p} onPick={choose} />)}</ul>
                    </>
                  )}

                  {query.trim().length < 2 && (recents?.length ?? 0) === 0 && (
                    <div className="py-10 text-center text-muted text-sm font-body">
                      Cherche parmi 3 000 aliments de la table Ciqual (ANSES),<br />avec 34 nutriments chacun.
                    </div>
                  )}

                  {results.length > 0 && <ul>{results.map(p => <ResultRow key={p.id} p={p} onPick={choose} />)}</ul>}

                  {foods && query.trim().length >= 2 && results.length === 0 && (
                    <p className="py-6 text-center text-muted text-sm">Rien dans Ciqual pour « {query} ».</p>
                  )}

                  {query.trim().length >= 2 && (
                    <div className="mt-4 space-y-2">
                      {online === null && (
                        <button onClick={searchOnline} disabled={onlineState === 'loading'} className="w-full h-11 rounded-xl border border-gym-border text-[13px] text-snow flex items-center justify-center gap-2 active:bg-surface-raised">
                          {onlineState === 'loading' ? <Loader2 size={15} className="animate-spin" /> : <Globe size={15} />}
                          Chercher un produit de marque (Open Food Facts)
                        </button>
                      )}
                      {onlineState === 'error' && (
                        <p className="text-[12px] text-warm text-center">Open Food Facts ne répond pas pour l'instant. Réessaie plus tard ou crée l'aliment à la main.</p>
                      )}
                      {online && online.length === 0 && <p className="text-[12px] text-muted text-center">Aucun produit trouvé en ligne.</p>}
                      {online && online.length > 0 && (
                        <>
                          <p className="text-[12px] text-muted font-body pt-2">Open Food Facts</p>
                          <ul>{online.map(o => <ResultRow key={o.id} p={{ id: o.id, name: o.name, sub: o.brand || 'Produit', per100: o.per100 }} onPick={choose} />)}</ul>
                        </>
                      )}
                      <button onClick={() => setCreating(true)} className="w-full h-11 rounded-xl text-[13px] text-muted flex items-center justify-center gap-2 active:bg-surface-raised">
                        <PencilLine size={15} /> Créer cet aliment moi-même
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ResultRow({ p, onPick }: { p: FoodPick; onPick: (p: FoodPick) => void }) {
  return (
    <li>
      <button onClick={() => onPick(p)} className="w-full text-left py-3 border-b border-gym-border/50 flex items-center gap-3 active:bg-surface-raised/60">
        <div className="flex-1 min-w-0">
          <div className="text-[14px] text-snow font-body leading-snug line-clamp-2">{p.name}</div>
          {p.sub && <div className="text-[11px] text-muted mt-0.5 truncate">{p.sub}</div>}
        </div>
        <div className="text-right shrink-0">
          <div className="text-[13px] font-tabular text-snow">{Math.round(p.per100[IDX.kcal])}</div>
          <div className="text-[10px] text-muted">kcal/100 g</div>
        </div>
      </button>
    </li>
  )
}

function CustomFoodForm({ initialName, onCancel, onCreated }: { initialName: string; onCancel: () => void; onCreated: (p: FoodPick) => void }) {
  const [name, setName] = useState(initialName)
  const [v, setV] = useState({ kcal: '', protein: '', carbs: '', fat: '' })
  const num = (s: string) => Math.max(0, Number(s.replace(',', '.')) || 0)

  const save = async () => {
    const per100 = new Array<number>(N_LEN).fill(0)
    per100[IDX.kcal] = num(v.kcal) || num(v.protein) * 4 + num(v.carbs) * 4 + num(v.fat) * 9
    per100[IDX.protein] = num(v.protein)
    per100[IDX.carbs] = num(v.carbs)
    per100[IDX.fat] = num(v.fat)
    const id = `custom-${crypto.randomUUID()}`
    await db.customFoods.add({ id, name: name.trim(), per100, createdAt: Date.now() })
    onCreated({ id, name: name.trim(), sub: 'Mon aliment', per100 })
  }

  const field = (key: keyof typeof v, label: string) => (
    <label className="block">
      <span className="text-[12px] text-muted">{label}</span>
      <input
        inputMode="decimal" value={v[key]} onChange={e => setV({ ...v, [key]: e.target.value })}
        className="mt-1 w-full h-11 rounded-xl bg-surface-raised px-3 text-snow font-tabular outline-none" placeholder="0"
      />
    </label>
  )

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-6">
      <button onClick={onCancel} className="text-[13px] text-muted mb-3">← Retour</button>
      <h3 className="font-display font-semibold text-snow text-lg">Nouvel aliment</h3>
      <p className="text-[12px] text-muted mt-1">Valeurs pour 100 g, comme sur l'étiquette. Les calories se calculent toutes seules si tu les laisses vides.</p>
      <label className="block mt-4">
        <span className="text-[12px] text-muted">Nom</span>
        <input value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full h-11 rounded-xl bg-surface-raised px-3 text-snow outline-none" />
      </label>
      <div className="grid grid-cols-2 gap-3 mt-3">
        {field('kcal', 'Calories (kcal)')}
        {field('protein', 'Protéines (g)')}
        {field('carbs', 'Glucides (g)')}
        {field('fat', 'Lipides (g)')}
      </div>
      <button onClick={save} disabled={!name.trim()} className="btn-primary w-full h-14 mt-6 disabled:opacity-40">Enregistrer et choisir la quantité</button>
    </div>
  )
}
