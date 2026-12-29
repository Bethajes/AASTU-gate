import { NavLink } from 'react-router-dom'
import { TAB_ITEMS } from './navItems'

/** Main navigation on phones and tablets, within thumb reach. */
export default function BottomNav() {
  return (
    <nav
      aria-label="Student portal"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5 max-w-xl mx-auto">
        {TAB_ITEMS.map((item) => (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.path === '/student'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-16 text-xs font-semibold border-t-[3px] ${
                  isActive ? 'text-aastu-blue border-aastu-blue' : 'text-slate-600 border-transparent'
                }`
              }
            >
              <item.Icon size={23} aria-hidden="true" />
              {item.name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
