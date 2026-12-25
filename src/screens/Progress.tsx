import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { TrendingUp, Trophy, Flame, Dumbbell, Clock } from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { db } from '../db/index'
import { estimateOneRM, getExercisePRs, calculateStreak } from '../lib/calculations'

type Range = 30 | 90 | 0

const RANGES: { label: string; value: Range }[] = [
  { label: '30 j', value: 30 },
  { label: '90 j', value: 90 },
  { label: 'Tout', value: 0 },
]

const tooltipStyle = {
  background: '#111118',
  border: '1px solid #2A2A3A',
  borderRadius: 10,
  fontSize: 12,
  fontFamily: 'Space Grotesk',
}

function startOfWeek(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

function formatVolume(v: number): string {
  return v >= 1000 ? `${(v / 1000).toFixed(1)} t` : `${Math.round(v)}`
}

export default function Progress() {
  const sessions = useLiveQuery(
    () => db.sessions.filter(s => s.finishedAt !== undefined).sortBy('startedAt'),
    [],
    []
  )
  const settings = useLiveQuery(() => db.settings.get('main'))
  const unit = settings?.unit ?? 'kg'

  const [selectedExId, setSelectedExId] = useState('')
  const [range, setRange] = useState<Range>(90)
  const [showAllHistory, setShowAllHistory] = useState(false)

  // Exercises that have at least one completed set, with session count
  const trained = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>()
    for (const s of sessions) {
      for (const ex of s.exercises) {
        if (!ex.sets.some(set => set.completed)) continue
        const cur = map.get(ex.exerciseId)
        map.set(ex.exerciseId, { id: ex.exerciseId, name: ex.exerciseName, count: (cur?.count ?? 0) + 1 })
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }, [sessions])

  const activeExId = selectedExId || trained[0]?.id || ''

  const chartData = useMemo(() => {
    if (!activeExId) return []
    const cutoff = range ? Date.now() - range * 86400000 : 0
    const rows: { date: string; weight: number; oneRM: number }[] = []
    for (const s of sessions) {
      if (s.startedAt < cutoff) continue
      const ex = s.exercises.find(e => e.exerciseId === activeExId)
      const done = ex?.sets.filter(set => set.completed && set.weight > 0) ?? []
      if (!done.length) continue
      const best = done.reduce((a, b) => (estimateOneRM(b.weight, b.reps) > estimateOneRM(a.weight, a.reps) ? b : a))
      rows.push({
        date: new Date(s.startedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
        weight: Math.max(...done.map(d => d.weight)),
        oneRM: estimateOneRM(best.weight, best.reps),
      })
    }
    return rows
  }, [sessions, activeExId, range])

  const weeklyVolume = useMemo(() => {
    const weeks: { label: string; volume: number }[] = []
    const thisWeek = startOfWeek(new Date())
    for (let i = 7; i >= 0; i--) {
      const start = new Date(thisWeek)
      start.setDate(start.getDate() - i * 7)
      const end = new Date(start)
      end.setDate(end.getDate() + 7)
      const volume = sessions
        .filter(s => s.startedAt >= start.getTime() && s.startedAt < end.getTime())
        .reduce((acc, s) =>
          acc + s.exercises.reduce((a, ex) =>
            a + ex.sets.filter(x => x.completed).reduce((v, x) => v + x.weight * x.reps, 0), 0), 0)
      weeks.push({ label: start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), volume: Math.round(volume) })
    }
    return weeks
  }, [sessions])

  const week = useMemo(() => {
    const start = startOfWeek(new Date()).getTime()
    const list = sessions.filter(s => s.startedAt >= start)
    const volume = list.reduce((acc, s) =>
      acc + s.exercises.reduce((a, ex) =>
        a + ex.sets.filter(x => x.completed).reduce((v, x) => v + x.weight * x.reps, 0), 0), 0)
    const sets = list.reduce((acc, s) =>
      acc + s.exercises.reduce((a, ex) => a + ex.sets.filter(x => x.completed).length, 0), 0)
    const minutes = list.reduce((acc, s) => acc + (s.finishedAt ? (s.finishedAt - s.startedAt) / 60000 : 0), 0)
    return { count: list.length, volume, sets, minutes: Math.round(minutes) }
  }, [sessions])

  const prs = useMemo(
    () => [...getExercisePRs(sessions).values()].sort((a, b) => b.date - a.date),
    [sessions]
  )
  const newPRIds = useMemo(() => {
    const last = sessions[sessions.length - 1]
    if (!last) return new Set<string>()
    return new Set(prs.filter(p => p.date === last.startedAt).map(p => p.exerciseId))
  }, [prs, sessions])

  const streak = calculateStreak(sessions)
  const first = chartData[0]
  const last = chartData[chartData.length - 1]
  const delta = first && last ? last.oneRM - first.oneRM : 0

  if (!sessions.length) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-8 text-center" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="w-16 h-16 rounded-2xl bg-surface border border-gym-border flex items-center justify-center mb-4">
          <TrendingUp size={28} className="text-muted" />
        </div>
        <h2 className="font-display font-bold text-snow text-xl mb-2">Ta progression apparaîtra ici</h2>
        <p className="text-muted text-sm font-body">Termine ta première séance pour voir tes courbes, ton volume et tes records.</p>
      </div>
    )
  }

  const history = showAllHistory ? [...sessions].reverse() : [...sessions].reverse().slice(0, 5)

  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-safe px-4 space-y-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 20px)' }}>
      <h1 className="font-display font-bold text-snow text-2xl">Progression</h1>

      {/* Week summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <Dumbbell size={14} className="text-charge mb-2" />
          <p className="font-display font-bold text-snow text-2xl font-tabular">{week.count}</p>
          <p className="text-muted text-xs font-body">séance{week.count > 1 ? 's' : ''} cette semaine</p>
        </div>
        <div className="card p-4">
          <Flame size={14} className="text-warm mb-2" />
          <p className="font-display font-bold text-snow text-2xl font-tabular">{streak}</p>
          <p className="text-muted text-xs font-body">jour{streak > 1 ? 's' : ''} d'affilée</p>
        </div>
        <div className="card p-4">
          <TrendingUp size={14} className="text-charge mb-2" />
          <p className="font-display font-bold text-snow text-2xl font-tabular">{formatVolume(week.volume)}</p>
          <p className="text-muted text-xs font-body">volume ({unit}) · {week.sets} séries</p>
        </div>
        <div className="card p-4">
          <Clock size={14} className="text-muted mb-2" />
          <p className="font-display font-bold text-snow text-2xl font-tabular">{week.minutes}<span className="text-sm text-muted ml-1">min</span></p>
          <p className="text-muted text-xs font-body">temps d'entraînement</p>
        </div>
      </div>

      {/* Exercise chart */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-semibold text-snow text-base">Par exercice</h2>
          <div className="flex gap-1 bg-surface-raised rounded-lg p-0.5">
            {RANGES.map(r => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                className={`px-2.5 py-1 rounded-md text-xs font-display font-semibold transition-colors ${
                  range === r.value ? 'bg-charge text-void' : 'text-muted'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-3 no-scrollbar">
          {trained.map(ex => (
            <button
              key={ex.id}
              onClick={() => setSelectedExId(ex.id)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full border text-xs font-display font-medium transition-colors ${
                activeExId === ex.id
                  ? 'bg-charge-dim border-charge text-charge'
                  : 'bg-surface-raised border-gym-border text-muted'
              }`}
            >
              {ex.name}
            </button>
          ))}
        </div>

        {chartData.length >= 2 ? (
          <>
            <div className="flex items-end justify-between mb-2">
              <div>
                <p className="text-muted text-xs font-body">1RM estimé</p>
                <p className="font-display font-bold text-snow text-3xl font-tabular leading-none">
                  {last.oneRM}<span className="text-base text-muted ml-1">{unit}</span>
                </p>
              </div>
              <p className={`font-display font-semibold text-sm font-tabular ${delta >= 0 ? 'text-charge' : 'text-alert'}`}>
                {delta >= 0 ? '+' : ''}{delta} {unit}
              </p>
            </div>
            <ResponsiveContainer width="100%" height={170}>
              <AreaChart data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
                <defs>
                  <linearGradient id="oneRmFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#39FF14" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#39FF14" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#2A2A3A" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#7070A0' }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tick={{ fontSize: 10, fill: '#7070A0' }} tickLine={false} axisLine={false} domain={['dataMin - 5', 'dataMax + 5']} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#F0F0FF' }} itemStyle={{ color: '#39FF14' }} />
                <Area type="monotone" dataKey="oneRM" name={`1RM (${unit})`} stroke="#39FF14" strokeWidth={2.5} fill="url(#oneRmFill)" dot={{ r: 3, fill: '#39FF14', strokeWidth: 0 }} />
                <Area type="monotone" dataKey="weight" name={`Charge max (${unit})`} stroke="#7070A0" strokeWidth={1.5} fill="none" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </>
        ) : (
          <p className="text-muted text-sm font-body text-center py-8">
            {chartData.length === 1
              ? 'Une seule séance sur cette période. La courbe apparaît dès la deuxième.'
              : 'Aucune séance sur cette période.'}
          </p>
        )}
      </div>

      {/* Weekly volume */}
      <div className="card p-4">
        <h2 className="font-display font-semibold text-snow text-base mb-3">Volume par semaine</h2>
        <ResponsiveContainer width="100%" height={130}>
          <BarChart data={weeklyVolume} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#7070A0' }} tickLine={false} axisLine={false} interval={1} />
            <YAxis width={40} tick={{ fontSize: 10, fill: '#7070A0' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(57,255,20,0.06)' }} labelStyle={{ color: '#F0F0FF' }} itemStyle={{ color: '#39FF14' }} formatter={(v: number) => [`${v} ${unit}`, 'Volume']} />
            <Bar dataKey="volume" fill="#39FF14" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* PRs */}
      {prs.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Trophy size={16} className="text-warm" />
            <h2 className="font-display font-semibold text-snow text-base">Records personnels</h2>
          </div>
          <div className="divide-y divide-gym-border">
            {prs.slice(0, 8).map(pr => (
              <div key={pr.exerciseId} className="flex items-center justify-between py-2.5">
                <div className="min-w-0">
                  <p className="text-snow text-sm font-display font-medium truncate flex items-center gap-2">
                    {pr.exerciseName}
                    {newPRIds.has(pr.exerciseId) && (
                      <span className="text-[10px] font-display font-bold bg-charge text-void px-1.5 py-0.5 rounded">NOUVEAU</span>
                    )}
                  </p>
                  <p className="text-muted text-xs font-body">
                    {pr.weight} {unit} × {pr.reps} · {new Date(pr.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <p className="font-display font-bold text-charge text-base font-tabular flex-shrink-0 ml-3">
                  {pr.oneRM} {unit}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div className="card p-4 mb-4">
        <h2 className="font-display font-semibold text-snow text-base mb-2">Historique</h2>
        <div className="divide-y divide-gym-border">
          {history.map(s => {
            const volume = s.exercises.reduce((acc, ex) =>
              acc + ex.sets.filter(x => x.completed).reduce((v, x) => v + x.weight * x.reps, 0), 0)
            const mins = s.finishedAt ? Math.round((s.finishedAt - s.startedAt) / 60000) : null
            return (
              <div key={s.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-snow text-sm font-display font-semibold">{s.programDayName}</p>
                  <p className="text-muted text-xs font-body">
                    {new Date(s.startedAt).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                    {mins !== null && ` · ${mins} min`}
                  </p>
                </div>
                <p className="font-display text-snow text-sm font-tabular">{formatVolume(volume)} {unit}</p>
              </div>
            )
          })}
        </div>
        {sessions.length > 5 && (
          <button
            onClick={() => setShowAllHistory(v => !v)}
            className="w-full mt-2 py-2 text-xs font-display font-semibold text-charge"
          >
            {showAllHistory ? 'Réduire' : `Voir les ${sessions.length} séances`}
          </button>
        )}
      </div>
    </div>
  )
}
