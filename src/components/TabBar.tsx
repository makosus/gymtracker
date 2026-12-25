import { Home, Dumbbell, TrendingUp, Settings, Apple, ChefHat } from 'lucide-react'
import type { Tab } from '../types'

interface TabBarProps {
  activeTab: Tab
  onTabChange: (tab: Tab) => void
  isWorkoutActive: boolean
}

const tabs: { id: Tab; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Accueil', Icon: Home },
  { id: 'workout', label: 'Séance', Icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrition', Icon: Apple },
  { id: 'recipes', label: 'Recettes', Icon: ChefHat },
  { id: 'progress', label: 'Progrès', Icon: TrendingUp },
  { id: 'settings', label: 'Réglages', Icon: Settings },
]

export default function TabBar({ activeTab, onTabChange, isWorkoutActive }: TabBarProps) {
  return (
    <nav
      className="relative bg-surface border-t border-gym-border safe-bottom z-50"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 8px)' }}
    >
      {/* Subtle top glow when workout active */}
      {isWorkoutActive && (
        <div className="absolute inset-x-0 top-0 h-px bg-charge opacity-60" />
      )}

      <div className="flex items-stretch h-14">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id
          const isWorkoutTab = id === 'workout'

          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 relative touch-none select-none active:scale-95 transition-transform duration-100"
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative">
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.2 : 1.6}
                  className={isActive ? 'text-charge' : 'text-muted'}
                />
                {/* Green pulse dot for active workout */}
                {isWorkoutTab && isWorkoutActive && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-charge">
                    <span className="absolute inset-0 rounded-full bg-charge animate-ping opacity-75" />
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-body font-medium leading-none ${
                  isActive ? 'text-charge' : 'text-muted'
                }`}
              >
                {label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
