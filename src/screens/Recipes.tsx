import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence } from 'framer-motion'
import { Heart, Plus, RefreshCw, Refrigerator, Search, X } from 'lucide-react'
import { db } from '../db'
import FridgePicker from '../components/FridgePicker'
import RecipeDetail from '../components/RecipeDetail'
import { INGREDIENT_MAP, shortName } from '../data/ingredients'
import { KIND_LABELS, RECIPES, type Recipe, type RecipeKind } from '../data/recipes'
import { IDX } from '../data/nutrients'
import { normalize } from '../lib/foodDb'
import {
  FILTER_TAGS, computeRecipe, generateIdeas, hasTag, matchRecipe, plainName, recipeById, recipeTags, useFoods,
  type Match, type RecipeNutrition, type RecipeTag,
} from '../lib/recipeEngine'

type View = 'fridge' | 'book' | 'saved'
const VIEWS: { id: View; label: string }[] = [
  { id: 'fridge', label: 'Mon frigo' },
  { id: 'book', label: 'Livre' },
  { id: 'saved', label: 'Favoris' },
]

export default function Recipes() {
  const [view, setView] = useState<View>('fridge')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [openRecipe, setOpenRecipe] = useState<Recipe | null>(null)
  const [seed, setSeed] = useState(0)
  const [kind, setKind] = useState<RecipeKind | null>(null)
  const [tag, setTag] = useState<RecipeTag | null>(null)
  const [query, setQuery] = useState('')

  const { foods, error } = useFoods()
  const pantryRows = useLiveQuery(() => db.pantry.toArray(), [], [])
  const savedRows = useLiveQuery(() => db.savedRecipes.toArray(), [], [])
  const pantry = useMemo(() => new Set(pantryRows.map(p => p.ingredientId)), [pantryRows])
  const savedIds = useMemo(() => new Set(savedRows.map(s => s.id)), [savedRows])

  const book = useMemo(
    () => new Map(foods ? RECIPES.map(r => [r.id, computeRecipe(r, foods)] as const) : []),
    [foods],
  )
  const nutritionOf = (r: Recipe): RecipeNutrition | null => book.get(r.id) ?? (foods ? computeRecipe(r, foods) : null)

  const matches = useMemo(
    () => RECIPES.map(r => ({ r, m: matchRecipe(r, pantry) }))
      .filter(x => x.m.have > 0)
      .sort((a, b) => a.m.missing.length - b.m.missing.length || b.m.have - a.m.have),
    [pantry],
  )
  const ready = matches.filter(x => x.m.missing.length === 0)
  const almost = matches.filter(x => x.m.missing.length > 0 && x.m.missing.length <= 2).slice(0, 12)
  const ideas = useMemo(() => generateIdeas(pantry, seed), [pantry, seed])

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return RECIPES.filter(r => {
      if (kind && r.kind !== kind) return false
      if (tag && !hasTag(recipeTags(r, book.get(r.id)?.perServing), tag)) return false
      if (!q) return true
      return normalize(r.name).includes(q) || r.ingredients.some(i => normalize(INGREDIENT_MAP.get(i.id)?.name ?? '').includes(q))
    })
  }, [query, kind, tag, book])

  const saved = useMemo(
    () => [...savedRows].sort((a, b) => b.savedAt - a.savedAt).map(s => recipeById(s.id)).filter((r): r is Recipe => !!r),
    [savedRows],
  )

  const card = (r: Recipe, m?: Match) => (
    <RecipeCard key={r.id} recipe={r} nutrition={nutritionOf(r)} match={m} saved={savedIds.has(r.id)} onOpen={() => setOpenRecipe(r)} />
  )

  return (
    <div className="h-full overflow-y-auto pb-8">
      <header className="px-4 pt-[max(env(safe-area-inset-top),16px)] pb-3">
        <h1 className="font-display font-bold text-2xl text-snow">Recettes</h1>
        <div className="mt-3 grid grid-cols-3 bg-surface-raised rounded-xl p-1">
          {VIEWS.map(t => (
            <button key={t.id} onClick={() => setView(t.id)} aria-pressed={view === t.id}
              className={`h-9 rounded-lg text-[14px] font-medium transition-colors ${view === t.id ? 'bg-charge text-void' : 'text-muted'}`}
            >{t.label}</button>
          ))}
        </div>
      </header>

      {error && (
        <p className="mx-4 mb-3 text-[13px] text-warm">Les valeurs nutritionnelles n’ont pas pu être chargées. Reconnecte-toi à internet et rouvre l’application.</p>
      )}

      {view === 'fridge' && (
        <div className="px-4">
          {pantry.size === 0 ? (
            <div className="card p-6 text-center">
              <Refrigerator size={36} className="mx-auto text-charge" strokeWidth={1.5} />
              <h2 className="mt-3 font-display font-semibold text-lg text-snow">Remplis ton frigo</h2>
              <p className="mt-1.5 text-[14px] text-muted leading-relaxed">Coche ce que tu as chez toi. Tu verras les recettes possibles et ce qu’il te manque pour les autres.</p>
              <button onClick={() => setPickerOpen(true)} className="btn-primary w-full h-12 mt-5"><Plus size={18} /> Ajouter mes ingrédients</button>
            </div>
          ) : (
            <>
              <div className="card p-3">
                <div className="flex flex-wrap gap-1.5">
                  {pantryRows.map(p => {
                    const i = INGREDIENT_MAP.get(p.ingredientId)
                    return i && (
                      <button key={i.id} onClick={() => db.pantry.delete(i.id)} aria-label={`Retirer ${shortName(i)}`}
                        className="h-8 pl-2.5 pr-2 rounded-full bg-surface-raised text-[13px] text-snow flex items-center gap-1.5"
                      ><span aria-hidden>{i.emoji}</span>{shortName(i)}<X size={13} className="text-muted" /></button>
                    )
                  })}
                  <button onClick={() => setPickerOpen(true)} className="h-8 px-3 rounded-full bg-charge-dim text-charge text-[13px] font-medium flex items-center gap-1"><Plus size={14} /> Ajouter</button>
                </div>
              </div>

              {ready.length > 0 && (
                <Section title="Tu as tout" count={ready.length}>{ready.map(x => card(x.r, x.m))}</Section>
              )}

              {ideas.length > 0 && (
                <Section
                  title="Idées avec ton frigo"
                  action={<button onClick={() => setSeed(s => s + 1)} className="h-9 -mr-2 px-2 text-[13px] text-charge flex items-center gap-1.5"><RefreshCw size={14} /> D’autres idées</button>}
                >{ideas.map(r => card(r))}</Section>
              )}

              {almost.length > 0 && (
                <Section title="Il manque un ou deux ingrédients">{almost.map(x => card(x.r, x.m))}</Section>
              )}

              {!ready.length && !ideas.length && !almost.length && (
                <p className="py-10 text-center text-sm text-muted">Ajoute encore quelques ingrédients, par exemple une protéine, un légume et un féculent.</p>
              )}
            </>
          )}
        </div>
      )}

      {view === 'book' && (
        <>
          <div className="px-4">
            <div className="flex items-center gap-2 bg-surface-raised rounded-2xl px-3 h-11">
              <Search size={17} className="text-muted shrink-0" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Recette ou ingrédient"
                className="flex-1 min-w-0 bg-transparent outline-none text-snow placeholder:text-muted text-base" />
              {query && <button onClick={() => setQuery('')} className="p-1 text-muted" aria-label="Effacer"><X size={16} /></button>}
            </div>
          </div>
          <ChipRow items={Object.keys(KIND_LABELS) as RecipeKind[]} value={kind} onChange={setKind} label={k => KIND_LABELS[k]} />
          <ChipRow items={FILTER_TAGS} value={tag} onChange={setTag} label={t => t} />
          <div className="px-4 mt-4 space-y-2.5">
            {filtered.map(r => card(r))}
            {!filtered.length && <p className="py-10 text-center text-sm text-muted">Aucune recette avec ces filtres. Retires-en un.</p>}
          </div>
        </>
      )}

      {view === 'saved' && (
        <div className="px-4 space-y-2.5">
          {saved.map(r => card(r))}
          {!saved.length && (
            <div className="py-12 text-center">
              <Heart size={28} className="mx-auto text-muted" strokeWidth={1.5} />
              <p className="mt-3 text-sm text-muted">Touche le cœur d’une recette pour la retrouver ici.</p>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {pickerOpen && <FridgePicker key="picker" pantry={pantry} onClose={() => setPickerOpen(false)} />}
        {openRecipe && (
          <RecipeDetail
            key={openRecipe.id} recipe={openRecipe} nutrition={nutritionOf(openRecipe)} pantry={pantry}
            saved={savedIds.has(openRecipe.id)} onClose={() => setOpenRecipe(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ title, count, action, children }: { title: string; count?: number; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="flex items-center justify-between min-h-9 mb-1.5">
        <h2 className="font-display font-semibold text-snow">{title}{count !== undefined && <span className="text-muted font-normal"> ({count})</span>}</h2>
        {action}
      </div>
      <div className="space-y-2.5">{children}</div>
    </section>
  )
}

function ChipRow<T extends string>({ items, value, onChange, label }: { items: T[]; value: T | null; onChange: (v: T | null) => void; label: (v: T) => string }) {
  return (
    <div className="flex gap-1.5 mt-3 px-4 overflow-x-auto no-scrollbar">
      {items.map(i => (
        <button key={i} onClick={() => onChange(value === i ? null : i)} aria-pressed={value === i}
          className={`shrink-0 h-9 px-3 rounded-full text-[13px] border ${value === i ? 'bg-charge-dim border-charge/60 text-charge' : 'border-gym-border text-muted'}`}
        >{label(i)}</button>
      ))}
    </div>
  )
}

function RecipeCard({ recipe, nutrition, match, saved, onOpen }: { recipe: Recipe; nutrition: RecipeNutrition | null; match?: Match; saved: boolean; onOpen: () => void }) {
  const v = nutrition?.perServing
  return (
    <button onClick={onOpen} className="card w-full p-3 flex items-center gap-3 text-left active:bg-surface-raised transition-colors">
      <span className="w-14 h-14 shrink-0 rounded-xl bg-surface-raised flex items-center justify-center text-3xl" aria-hidden>{recipe.emoji}</span>
      <span className="flex-1 min-w-0">
        <span className="block font-display font-medium text-[15px] leading-snug text-snow">{recipe.name}</span>
        <span className="block mt-1 text-[12px] text-muted font-tabular">
          {recipe.minutes} min{v && <>, {Math.round(v[IDX.kcal])} kcal, <span className="text-charge">{Math.round(v[IDX.protein])} g de protéines</span></>}
        </span>
        {match && match.missing.length > 0 && (
          <span className="block mt-1 text-[12px] text-warm">Il manque : {match.missing.map(i => plainName(i)).join(', ')}</span>
        )}
      </span>
      {saved && <Heart size={16} className="shrink-0 text-charge fill-charge" aria-label="Favori" />}
    </button>
  )
}
