import { useState, useEffect } from 'react'
import { seedIfEmpty } from './db/seed'
import { getNutritionSettings } from './lib/nutrition'
import TabBar from './components/TabBar'
import Home from './screens/Home'
import Workout from './screens/Workout'
import Nutrition from './screens/Nutrition'
import Recipes from './screens/Recipes'
import Progress from './screens/Progress'
import Settings from './screens/Settings'
import type { Tab } from './types'

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    seedIfEmpty().then(getNutritionSettings).then(() => setIsReady(true))
  }, [])

  const handleStartWorkout = (sessionId: string) => {
    setActiveSessionId(sessionId)
    setActiveTab('workout')
  }

  const handleFinishWorkout = () => {
    setActiveSessionId(null)
    setActiveTab('home')
  }

  if (!isReady) {
    return (
      <div className="flex-1 flex items-center justify-center bg-void">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-charge border-t-transparent animate-spin" />
          <p className="text-muted text-sm font-body">Chargement…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-void overflow-hidden">
      <main className="flex-1 overflow-hidden relative">
        <div className={activeTab === 'home' ? 'h-full' : 'hidden h-full'}>
          <Home activeSessionId={activeSessionId} onStartWorkout={handleStartWorkout} onTabChange={setActiveTab} />
        </div>
        <div className={activeTab === 'workout' ? 'h-full' : 'hidden h-full'}>
          <Workout sessionId={activeSessionId} onFinish={handleFinishWorkout} onStart={handleStartWorkout} />
        </div>
        <div className={activeTab === 'nutrition' ? 'h-full' : 'hidden h-full'}>
          <Nutrition />
        </div>
        <div className={activeTab === 'recipes' ? 'h-full' : 'hidden h-full'}>
          <Recipes />
        </div>
        <div className={activeTab === 'progress' ? 'h-full' : 'hidden h-full'}>
          <Progress />
        </div>
        <div className={activeTab === 'settings' ? 'h-full' : 'hidden h-full'}>
          <Settings />
        </div>
      </main>
      <TabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isWorkoutActive={activeSessionId !== null}
      />
    </div>
  )
}
