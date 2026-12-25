import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Search, X } from 'lucide-react'
import { db } from '../db'
import { CAT_LABELS, INGREDIENTS, shortName, type IngCat } from '../data/ingredients'
import { normalize } from '../lib/foodDb'

const CATS = Object.keys(CAT_LABELS) as IngCat[]
const PICKABLE = INGREDIENTS.filter(i => !i.staple)

export default function FridgePicker({ pantry, onClose }: { pantry: Set<string>; onClose: () => void }) {
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const q = normalize(query.trim())
    return CATS
      .map(cat => ({ cat, items: PICKABLE.filter(i => i.cat === cat && (!q || normalize(i.name).includes(q))) }))
      .filter(g => g.items.length)
  }, [query])

  const toggle = (id: string) =>
    pantry.has(id) ? db.pantry.delete(id) : db.pantry.put({ ingredientId: id, addedAt: Date.now() })

  return (
    <motion.div className="fixed inset-0 z-[60] flex flex-col justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <motion.div
        role="dialog" aria-label="Mon frigo"
        className="relative bg-surface border-t border-gym-border rounded-t-3xl h-[90%] flex flex-col"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 320 }}
      >
        <div className="px-4 pt-3 pb-3">
          <div className="mx-auto w-10 h-1 rounded-full bg-gym-border mb-3" />
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-snow">Qu’est-ce que tu as ?</h2>
            <button onClick={onClose} className="p-2 -mr-2 text-muted" aria-label="Fermer"><X size={20} /></button>
          </div>
          <div className="mt-2 flex items-center gap-2 bg-surface-raised rounded-2xl px-3 h-12">
            <Search size={18} className="text-muted shrink-0" />
            <input
              value={query} onChange={e => setQuery(e.target.value)} placeholder="Chercher un ingrédient"
              className="flex-1 min-w-0 bg-transparent outline-none text-snow placeholder:text-muted text-base"
            />
            {query && <button onClick={() => setQuery('')} className="p-1 text-muted" aria-label="Effacer"><X size={16} /></button>}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-5">
          {groups.map(({ cat, items }) => (
            <section key={cat}>
              <h3 className="text-[13px] text-muted mb-2">{CAT_LABELS[cat].label}</h3>
              <div className="flex flex-wrap gap-2">
                {items.map(i => {
                  const on = pantry.has(i.id)
                  return (
                    <button
                      key={i.id} onClick={() => toggle(i.id)} aria-pressed={on}
                      className={`h-10 px-3 rounded-full border text-[14px] flex items-center gap-1.5 active:scale-95 transition ${
                        on ? 'bg-charge-dim border-charge/60 text-charge' : 'border-gym-border text-snow'
                      }`}
                    >
                      <span aria-hidden>{i.emoji}</span>{shortName(i)}{on && <Check size={14} />}
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
          {!groups.length && <p className="py-8 text-center text-sm text-muted">Cet ingrédient n’est pas dans la liste.</p>}
          <p className="text-[12px] text-muted leading-relaxed">
            Huile, vinaigre, moutarde, sauce soja, miel, sel et épices sont considérés comme toujours présents.
          </p>
        </div>

        <div className="px-4 pt-3 border-t border-gym-border" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
          <button onClick={onClose} className="btn-primary w-full h-14">
            {pantry.size ? `Voir les recettes (${pantry.size} ingrédient${pantry.size > 1 ? 's' : ''})` : 'Fermer'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
