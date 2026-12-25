import type { Table } from 'dexie'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, Upload, ChevronRight, Check } from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import { db } from '../db/index'
import ProgramEditor from '../components/ProgramEditor'
import ApiKeyForm from '../components/ApiKeyForm'
import { clearApiKey, useHasApiKey } from '../lib/photoAi'
import type { Settings as SettingsType } from '../types'

export default function Settings() {
  const settings = useLiveQuery(() => db.settings.get('main'))
  const program = useLiveQuery(() => db.program.get('main'))
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [])
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], [])

  const [editorOpen, setEditorOpen] = useState(false)
  const hasKey = useHasApiKey()
  const [keyOpen, setKeyOpen] = useState(false)
  const [exportDone, setExportDone] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const updateSetting = async <K extends keyof SettingsType>(key: K, value: SettingsType[K]) => {
    await db.settings.update('main', { [key]: value })
  }

  const handleExport = async () => {
    const data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      program,
      exercises,
      sessions,
      foodLog: await db.foodLog.toArray(),
      nutrition: await db.nutrition.toArray(),
      pantry: await db.pantry.toArray(),
      savedRecipes: await db.savedRecipes.toArray(),
      customFoods: await db.customFoods.toArray(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gymtracker-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setExportDone(true)
    setTimeout(() => setExportDone(false), 2000)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      if (!data.version || !data.settings || !data.program) {
        setImportError('Fichier invalide.')
        return
      }
      const nutritionTables = [db.foodLog, db.nutrition, db.pantry, db.savedRecipes, db.customFoods]
      await db.transaction('rw', [db.settings, db.program, db.exercises, db.sessions, ...nutritionTables], async () => {
        await db.settings.clear()
        await db.program.clear()
        await db.exercises.clear()
        await db.sessions.clear()
        await db.settings.add(data.settings)
        await db.program.add(data.program)
        if (data.exercises?.length) await db.exercises.bulkAdd(data.exercises)
        if (data.sessions?.length) await db.sessions.bulkAdd(data.sessions)
        // Une sauvegarde v1 ne contient pas la nutrition : on garde alors celle de l’appareil.
        for (const table of nutritionTables) {
          const rows = data[table.name]
          if (!Array.isArray(rows)) continue
          await table.clear()
          await (table as Table).bulkAdd(rows)
        }
      })
      setImportError(null)
    } catch {
      setImportError('Erreur lors de l\'import. Vérifie le fichier.')
    }
  }

  if (!settings) return <div className="flex-1 bg-void" />

  const restOptions = [60, 90, 120, 150, 180]
  const stepOptions = [1, 1.25, 2, 2.5, 5]

  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-safe px-4 space-y-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 20px)' }}>

      <h1 className="font-display font-bold text-snow text-2xl">Réglages</h1>

      {/* Programme */}
      <section>
        <h2 className="text-muted text-xs font-display font-semibold uppercase tracking-wide mb-2">Programme</h2>
        <div className="card divide-y divide-gym-border">
          <button onClick={() => setEditorOpen(true)} className="w-full flex items-center justify-between p-4 text-left active:bg-surface-raised transition-colors">
            <div>
              <p className="font-display font-medium text-snow text-sm">Modifier le programme</p>
              <p className="text-muted text-xs font-body mt-0.5">{program?.days.length} jours dont {program?.days.filter(d => d.isRest).length} de repos</p>
            </div>
            <ChevronRight size={16} className="text-muted" />
          </button>
          <div className="p-4">
            <p className="font-display font-medium text-snow text-sm mb-2">Jours du cycle</p>
            <div className="space-y-1">
              {program?.days.map((day, i) => (
                <div key={day.id} className={`flex items-center gap-3 py-1.5 ${i === program.currentDayIndex ? 'text-charge' : 'text-muted'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${i === program.currentDayIndex ? 'bg-charge' : 'bg-gym-border'}`} />
                  <span className="font-body text-sm">{day.name}</span>
                  {i === program.currentDayIndex && <span className="text-xs font-display font-semibold ml-auto">← suivant</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Préférences */}
      <section>
        <h2 className="text-muted text-xs font-display font-semibold uppercase tracking-wide mb-2">Préférences</h2>
        <div className="card divide-y divide-gym-border">

          {/* Units */}
          <div className="p-4">
            <p className="font-display font-medium text-snow text-sm mb-2">Unité de poids</p>
            <div className="flex gap-2">
              {(['kg', 'lbs'] as const).map(unit => (
                <button
                  key={unit}
                  onClick={() => updateSetting('unit', unit)}
                  className={`flex-1 py-2.5 rounded-xl font-display font-semibold text-sm transition-all active:scale-95 ${
                    settings.unit === unit
                      ? 'bg-charge text-void'
                      : 'bg-surface-raised border border-gym-border text-muted'
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          {/* Rest time */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="font-display font-medium text-snow text-sm">Repos par défaut</p>
              <span className="font-display font-bold text-charge text-sm">{settings.defaultRestSeconds}s</span>
            </div>
            <div className="flex gap-2">
              {restOptions.map(opt => (
                <button
                  key={opt}
                  onClick={() => updateSetting('defaultRestSeconds', opt)}
                  className={`flex-1 py-2 rounded-xl font-display font-medium text-xs transition-all active:scale-95 ${
                    settings.defaultRestSeconds === opt
                      ? 'bg-charge text-void'
                      : 'bg-surface-raised border border-gym-border text-muted'
                  }`}
                >
                  {opt >= 60 ? `${opt / 60}m${opt % 60 ? `${opt % 60}s` : ''}` : `${opt}s`}
                </button>
              ))}
            </div>
          </div>

          {/* Weight step */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="font-display font-medium text-snow text-sm">Pas de poids</p>
              <span className="font-display font-bold text-charge text-sm">{settings.weightStep} {settings.unit}</span>
            </div>
            <div className="flex gap-2">
              {stepOptions.map(opt => (
                <button
                  key={opt}
                  onClick={() => updateSetting('weightStep', opt)}
                  className={`flex-1 py-2 rounded-xl font-display font-medium text-xs transition-all active:scale-95 ${
                    settings.weightStep === opt
                      ? 'bg-charge text-void'
                      : 'bg-surface-raised border border-gym-border text-muted'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Image style */}
          <div className="p-4">
            <p className="font-display font-medium text-snow text-sm mb-2">Style des images</p>
            <div className="flex gap-2">
              {([['svg', 'Illustrations'], ['photo', 'Photos']] as const).map(([style, label]) => (
                <button
                  key={style}
                  onClick={() => updateSetting('imageStyle', style)}
                  className={`flex-1 py-2.5 rounded-xl font-display font-semibold text-sm transition-all active:scale-95 ${
                    settings.imageStyle === style
                      ? 'bg-charge text-void'
                      : 'bg-surface-raised border border-gym-border text-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Analyse des photos */}
      <section>
        <h2 className="text-muted text-xs font-display font-semibold uppercase tracking-wide mb-2">Photos de repas</h2>
        <div className="card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display font-medium text-snow text-sm">Clé API Claude</p>
              <p className="text-muted text-xs font-body mt-0.5">{hasKey ? 'Enregistrée sur cet appareil' : 'Nécessaire pour analyser tes photos'}</p>
            </div>
            {hasKey ? (
              <button onClick={() => { clearApiKey(); setKeyOpen(false) }} className="h-9 px-3 rounded-full border border-gym-border text-[13px] text-alert active:bg-surface-raised">Supprimer</button>
            ) : (
              <button onClick={() => setKeyOpen(o => !o)} aria-expanded={keyOpen} className="h-9 px-3 rounded-full border border-gym-border text-[13px] text-snow active:bg-surface-raised">{keyOpen ? 'Fermer' : 'Ajouter'}</button>
            )}
          </div>
          {keyOpen && !hasKey && (
            <div className="mt-4 pt-4 border-t border-gym-border">
              <ApiKeyForm onSaved={() => { setKeyOpen(false) }} />
            </div>
          )}
        </div>
      </section>

      {/* Export / Import */}
      <section>
        <h2 className="text-muted text-xs font-display font-semibold uppercase tracking-wide mb-2">Données</h2>
        <div className="card divide-y divide-gym-border">
          <button
            onClick={handleExport}
            className="w-full flex items-center gap-3 p-4 active:bg-surface-raised transition-colors"
          >
            {exportDone
              ? <Check size={18} className="text-charge" />
              : <Download size={18} className="text-muted" />}
            <div className="text-left">
              <p className="font-display font-medium text-snow text-sm">
                {exportDone ? 'Exporté !' : 'Exporter mes données'}
              </p>
              <p className="text-muted text-xs font-body">Télécharger un fichier JSON de sauvegarde</p>
            </div>
          </button>

          <label className="w-full flex items-center gap-3 p-4 active:bg-surface-raised transition-colors cursor-pointer">
            <Upload size={18} className="text-muted" />
            <div className="text-left">
              <p className="font-display font-medium text-snow text-sm">Importer des données</p>
              <p className="text-muted text-xs font-body">Restaurer depuis un fichier JSON</p>
            </div>
            <input type="file" accept=".json" className="hidden" onChange={handleImport} />
          </label>
          {importError && (
            <p className="px-4 pb-3 text-alert text-xs font-body">{importError}</p>
          )}
        </div>
      </section>

      {/* Stats */}
      <section className="pb-6">
        <h2 className="text-muted text-xs font-display font-semibold uppercase tracking-wide mb-2">À propos</h2>
        <div className="card p-4">
          <div className="flex justify-between py-1">
            <span className="text-muted text-sm font-body">Séances enregistrées</span>
            <span className="font-display font-semibold text-snow text-sm">{(sessions ?? []).length}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-muted text-sm font-body">Exercices dans la bibliothèque</span>
            <span className="font-display font-semibold text-snow text-sm">{exercises?.length ?? 0}</span>
          </div>
          <div className="flex justify-between py-1 border-t border-gym-border mt-1 pt-2">
            <span className="text-muted text-sm font-body">Version</span>
            <span className="font-display font-medium text-muted text-sm">0.1.0</span>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {editorOpen && <ProgramEditor onClose={() => setEditorOpen(false)} />}
      </AnimatePresence>
    </div>
  )
}
