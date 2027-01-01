import { NavLink } from 'react-router-dom'
import { Calendar, Home, Medal, Megaphone, Trophy } from 'lucide-react'
import { cn } from '../../lib/utils'

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/results', label: 'Results', icon: Medal, end: false },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy, end: false },
  { to: '/schedule', label: 'Schedule', icon: Calendar, end: false },
  { to: '/announcements', label: 'Announcements', icon: Megaphone, end: false },
] as const

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-5 items-stretch">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-label={item.label}
              className={({ isActive }) =>
                cn(
                  'flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[9px] leading-tight font-medium transition-colors sm:text-[10px]',
                  isActive
                    ? 'font-semibold text-teal'
                    : 'text-neutral-500 hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'h-5 w-5 shrink-0',
                      isActive ? 'text-teal' : 'text-neutral-500',
                    )}
                    aria-hidden="true"
                  />
                  <span className="max-w-full truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
