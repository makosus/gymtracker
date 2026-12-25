import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Check, Clock, Heart, Minus, Plus } from 'lucide-react'
import { db } from '../db'
import NutrientPanel from './NutrientPanel'
import { INGREDIENT_MAP } from '../data/ingredients'
import type { Recipe } from '../data/recipes'
import { IDX, fmt, scaleVector } from '../data/nutrients'
import { findInPantry, formatQty, plainName, recipeTags, type RecipeNutrition } from '../lib/recipeEngine'
import { MEALS, addFoodEntry, dateKey } from '../lib/nutrition'
import type { MealId } from '../types'

interface Props {
  recipe: Recipe
  nutrition: RecipeNutrition | null
  pantry: Set<string>
  saved: boolean
  onClose: () => void
}

function defaultMeal(kind: Recipe['kind']): MealId {
  if (kind === 'breakfast') return 'breakfast'
  if (kind === 'snack') return 'snack'
  return new Date().getHours() < 16 ? 'lunch' : 'dinner'
}

export default function RecipeDetail({ recipe, nutrition, pantry, saved, onClose }: Props) {
  const [servings, setServings] = useState(recipe.servings)
  const [meal, setMeal] = useState<MealId>(defaultMeal(recipe.kind))
  const [portions, setPortions] = useState(1)
  const [added, setAdded] = useState(false)

  const v = nutrition?.perServing
  const factor = servings / recipe.servings

  const toggleSaved = () =>
    saved ? db.savedRecipes.delete(recipe.id) : db.savedRecipes.put({ id: recipe.id, savedAt: Date.now() })

  const addToLog = async () => {
    if (!nutrition) return
    await addFoodEntry({
      date: dateKey(), meal, name: recipe.name,
      grams: nutrition.gramsPerServing * portions, n: scaleVector(nutrition.perServing, portions),
    })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2500)
  }

  const macros = v && [
    { label: 'Protéines', g: v[IDX.protein], kcal: v[IDX.protein] * 4, color: '#39FF14' },
    { label: 'Glucides', g: v[IDX.carbs], kcal: v[IDX.carbs] * 4, color: '#4DA3FF' },
    { label: 'Lipides', g: v[IDX.fat], kcal: v[IDX.fat] * 9, color: '#FFB347' },
  ]

  return (
    <motion.div
      role="dialog" aria-label={recipe.name}
      className="fixed inset-0 z-[60] bg-void overflow-y-auto"
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 34, stiffness: 340 }}
    >
      <div className="sticky top-0 z-10 bg-void/95 flex items-center justify-between px-2 pb-1 pt-[max(env(safe-area-inset-top),8px)]">
        <button onClick={onClose} className="w-11 h-11 flex items-center justify-center text-snow" aria-label="Retour"><ArrowLeft size={22} /></button>
        <button onClick={toggleSaved} className="w-11 h-11 flex items-center justify-center" aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'} aria-pressed={saved}>
          <Heart size={22} className={saved ? 'text-charge fill-charge' : 'text-muted'} />
        </button>
      </div>

      <div className="px-4 pb-10">
        <div className="text-6xl" aria-hidden>{recipe.emoji}</div>
        <h1 className="mt-3 font-display font-bold text-[26px] leading-tight text-snow">{recipe.name}</h1>
        <p className="mt-2 text-[13px] text-muted flex items-center gap-1.5"><Clock size={14} /> {recipe.minutes} min{recipe.generated && ', composée avec ton frigo'}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {recipeTags(recipe, v).map(t => (
            <span key={t} className="px-2.5 py-1 rounded-full bg-surface-raised text-[12px] text-snow">{t}</span>
          ))}
        </div>

        {/* Macros */}
        {v && macros && (
          <section className="card mt-5 p-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display font-bold text-4xl text-snow font-tabular">{Math.round(v[IDX.kcal])}</span>
              <span className="text-sm text-muted">kcal par portion</span>
            </div>
            <div className="mt-4 flex h-2 rounded-full overflow-hidden gap-0.5" aria-hidden>
              {macros.map(m => <div key={m.label} style={{ flexGrow: Math.max(m.kcal, 0.1), background: m.color }} />)}
            </div>
            <div className="grid grid-cols-3 mt-3">
              {macros.map(m => (
                <div key={m.label}>
                  <div className="font-display font-semibold text-lg text-snow font-tabular">{fmt(m.g, 0)} g</div>
                  <div className="text-[12px] text-muted flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: m.color }} />{m.label}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ingrédients */}
        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-snow">Ingrédients</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => setServings(s => Math.max(1, s - 1))} className="w-9 h-9 rounded-full bg-surface-raised flex items-center justify-center text-snow" aria-label="Moins de portions"><Minus size={16} /></button>
              <span className="text-[13px] text-snow font-tabular min-w-[72px] text-center">{servings} portion{servings > 1 ? 's' : ''}</span>
              <button onClick={() => setServings(s => Math.min(12, s + 1))} className="w-9 h-9 rounded-full bg-surface-raised flex items-center justify-center text-snow" aria-label="Plus de portions"><Plus size={16} /></button>
            </div>
          </div>
          <ul className="mt-2">
            {recipe.ingredients.map(it => {
              const ing = INGREDIENT_MAP.get(it.id)
              if (!ing) return null
              const found = findInPantry(it.id, pantry)
              const swap = found && found.id !== ing.id
              return (
                <li key={it.id} className="py-2.5 border-b border-gym-border/50 flex items-center gap-3">
                  <span className="text-xl w-7 text-center" aria-hidden>{ing.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] text-snow">{ing.name}</div>
                    {(swap || it.optional) && (
                      <div className="text-[12px] text-muted">{swap ? `Tu peux utiliser : ${plainName(found)}` : 'Facultatif'}</div>
                    )}
                  </div>
                  <span className="text-[13px] text-muted font-tabular text-right">{formatQty(it, factor)}</span>
                  <span className="w-4 shrink-0">{found && <Check size={16} className="text-charge" aria-label="Tu l’as" />}</span>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Préparation */}
        <section className="mt-7">
          <h2 className="font-display font-semibold text-lg text-snow">Préparation</h2>
          <ol className="mt-3 space-y-4">
            {recipe.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-6 h-6 shrink-0 rounded-full bg-surface-raised text-charge text-[13px] font-display font-semibold flex items-center justify-center">{i + 1}</span>
                <p className="text-[15px] leading-relaxed text-snow">{s}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Journal */}
        {nutrition && (
          <section className="card mt-8 p-4">
            <h2 className="font-display font-semibold text-snow">Je l’ai mangée</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {MEALS.map(m => (
                <button key={m.id} onClick={() => setMeal(m.id)} aria-pressed={meal === m.id}
                  className={`h-10 rounded-xl text-[13px] border ${meal === m.id ? 'bg-charge-dim border-charge/60 text-charge' : 'border-gym-border text-muted'}`}
                >{m.label}</button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[14px] text-snow">Portions mangées</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setPortions(p => Math.max(0.5, p - 0.5))} className="w-9 h-9 rounded-full bg-surface-raised flex items-center justify-center text-snow" aria-label="Moins"><Minus size={16} /></button>
                <span className="w-10 text-center text-snow font-tabular">{fmt(portions, 1)}</span>
                <button onClick={() => setPortions(p => Math.min(6, p + 0.5))} className="w-9 h-9 rounded-full bg-surface-raised flex items-center justify-center text-snow" aria-label="Plus"><Plus size={16} /></button>
              </div>
            </div>
            <button onClick={addToLog} disabled={added} className="btn-primary w-full h-12 mt-4">
              {added ? <><Check size={18} /> Ajoutée au journal</> : `Ajouter au journal, ${Math.round(nutrition.perServing[IDX.kcal] * portions)} kcal`}
            </button>
          </section>
        )}

        {/* Micronutriments */}
        {v && (
          <section className="card mt-5 px-4">
            <h2 className="pt-4 font-display font-semibold text-snow">Tous les nutriments, par portion</h2>
            <p className="text-[12px] text-muted mt-0.5 pb-1">Pourcentage des repères journaliers adultes.</p>
            <NutrientPanel values={v} defaultOpen />
          </section>
        )}
        <p className="mt-4 text-[12px] leading-relaxed text-muted">
          Calculé avec les ingrédients de la table Ciqual 2020 (ANSES), facultatifs compris et avant cuisson : la cuisson réduit surtout les vitamines C et B9.
          Pour une allergie, vérifie toujours les étiquettes.
        </p>
      </div>
    </motion.div>
  )
}
