import { fmt } from '../data/nutrients'

interface Props {
  kcal: number
  kcalGoal: number
  protein: number
  proteinGoal: number
  carbs: number
  carbsGoal: number
  fat: number
  fatGoal: number
}

function Ring({ value, goal }: { value: number; goal: number }) {
  const size = 148
  const stroke = 11
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const ratio = goal > 0 ? value / goal : 0
  const over = ratio > 1.05
  const dash = Math.min(1, ratio) * c
  const remaining = Math.round(goal - value)
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1C1C28" strokeWidth={stroke} />
        {dash > 0.5 && <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={over ? '#FF4A4A' : '#39FF14'} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: 'stroke-dasharray 600ms cubic-bezier(.2,.8,.2,1)' }}
        />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-bold text-[30px] leading-none text-snow font-tabular">{Math.round(value)}</span>
        <span className="text-[11px] text-muted mt-1 font-body">sur {Math.round(goal)} kcal</span>
        <span className={`text-[11px] mt-1 font-medium ${over ? 'text-alert' : 'text-charge'}`}>
          {remaining >= 0 ? `${remaining} restantes` : `${-remaining} en trop`}
        </span>
      </div>
    </div>
  )
}

function Bar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[12px] text-muted font-body">{label}</span>
        <span className="text-[12px] font-tabular text-snow">
          {fmt(value, 0)}<span className="text-muted"> / {Math.round(goal)} g</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-surface-raised overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

export default function MacroRing(p: Props) {
  return (
    <div className="card p-4 flex items-center gap-4">
      <Ring value={p.kcal} goal={p.kcalGoal} />
      <div className="flex-1 min-w-0 flex flex-col gap-3.5">
        <Bar label="Protéines" value={p.protein} goal={p.proteinGoal} color="#39FF14" />
        <Bar label="Glucides" value={p.carbs} goal={p.carbsGoal} color="#4DA3FF" />
        <Bar label="Lipides" value={p.fat} goal={p.fatGoal} color="#FFB347" />
      </div>
    </div>
  )
}
