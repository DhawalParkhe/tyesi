import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/useStore'
import { HiOutlineHome, HiOutlineLightBulb, HiOutlineCollection, HiOutlineCog, HiOutlineLogout, HiOutlineShare, HiOutlineClipboardCheck } from 'react-icons/hi'
import { RiFlashlightLine } from 'react-icons/ri'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: HiOutlineHome },
  { path: '/solve', label: 'Solve', icon: HiOutlineLightBulb },
  { path: '/questions', label: 'Questions', icon: HiOutlineCollection },
  { path: '/exam', label: 'Assessment', icon: HiOutlineClipboardCheck },
  { path: '/knowledge', label: 'Knowledge Graph', icon: HiOutlineShare },
  { path: '/settings', label: 'Settings', icon: HiOutlineCog },
]

const tierColors = {
  free: 'text-dark-300',
  student: 'text-accent-cyan',
  pro: 'text-accent-violet',
  enterprise: 'text-accent-amber',
}

export default function Navbar() {
  const location = useLocation()
  const { user, tier, logout } = useAuthStore()

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-strong">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2.5 group flex-shrink-0">
          <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center shadow-lg group-hover:shadow-accent-blue/30 transition-shadow">
            <RiFlashlightLine className="text-white text-lg" />
          </div>
          <span className="text-xl font-bold gradient-text">EduGraph</span>
        </Link>

        {/* Nav Links */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            const Icon = item.icon
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-300
                  ${isActive ? 'text-white' : 'text-dark-200 hover:text-white hover:bg-dark-700/50'}`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute inset-0 gradient-bg-subtle rounded-xl border border-accent-blue/20"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <Icon className="relative z-10 text-lg" />
                <span className="relative z-10 hidden md:inline">{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* User Area */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className={`hidden sm:inline text-xs font-semibold uppercase tracking-wider ${tierColors[tier] || tierColors.free}`}>
            {tier}
          </span>
          <div className="flex items-center gap-2.5">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user?.name || 'Profile'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-accent-blue/40"
              />
            ) : (
              <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white text-sm font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <span className="hidden lg:inline text-sm font-medium text-dark-100 max-w-[120px] truncate">
              {user?.name || 'Learner'}
            </span>
            <button
              onClick={logout}
              className="text-dark-300 hover:text-accent-rose transition-colors p-1"
              title="Logout"
              aria-label="Logout"
            >
              <HiOutlineLogout className="text-lg" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
