import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  IDX, MACRO_DETAILS, MINERALS, VITAMINS, fmt,
  type NutrientDef, type NutrientVector,
} from '../data/nutrients'

interface Props {
  values: NutrientVector
  /** Si défini, les barres comparent à ce pourcentage du repère journalier (ex. 1 pour une journée). */
  dailyShare?: number
  /** Ouvre toutes les sections par défaut. */
  defaultOpen?: boolean
}

function Row({ def, value, share }: { def: NutrientDef; value: number; share: number }) {
  const target = def.target ? def.target * share : undefined
  const pct = target ? (value / target) * 100 : 0
  const over = def.limit && pct > 100
  const barColor = over ? 'bg-alert' : pct >= 100 ? 'bg-charge' : 'bg-charge/70'
  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-snow font-body">{def.label}</span>
        <span className="text-[13px] font-tabular text-snow">
          {fmt(value, def.decimals)}
          <span className="text-muted"> {def.unit}</span>
          {target !== undefined && (
            <span className={`ml-2 text-[11px] ${over ? 'text-alert' : 'text-muted'}`}>
              {Math.round(pct)}%
            </span>
          )}
        </span>
      </div>
      {target !== undefined && (
        <div className="mt-1.5 h-1 rounded-full bg-surface-raised overflow-hidden">
          <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
      )}
    </div>
  )
}

function Section({ title, defs, values, share, open: initial }: { title: string; defs: NutrientDef[]; values: NutrientVector; share: number; open: boolean }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="border-t border-gym-border first:border-t-0">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between py-3 text-left" aria-expanded={open}>
        <span className="text-sm font-display font-semibold text-snow">{title}</span>
        <ChevronDown size={16} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="pb-2 divide-y divide-gym-border/40">
          {defs.map(d => <Row key={d.key} def={d} value={values[IDX[d.key]] ?? 0} share={share} />)}
        </div>
      )}
    </div>
  )
}

export default function NutrientPanel({ values, dailyShare = 1, defaultOpen = false }: Props) {
  return (
    <div>
      <Section title="Détail des glucides et lipides" defs={MACRO_DETAILS} values={values} share={dailyShare} open={defaultOpen} />
      <Section title="Minéraux" defs={MINERALS} values={values} share={dailyShare} open={defaultOpen} />
      <Section title="Vitamines" defs={VITAMINS} values={values} share={dailyShare} open={defaultOpen} />
      <p className="py-3 border-t border-gym-border text-[12px] leading-relaxed text-muted">
        Un 0 peut vouloir dire que la valeur n’a pas été mesurée, surtout pour l’iode, le sélénium et la vitamine D.
      </p>
    </div>
  )
}
