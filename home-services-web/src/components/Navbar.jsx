import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LogOut, ClipboardList, ShieldAlert, Sparkles, User } from 'lucide-react'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  const isActive = (path) => location.pathname === path

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        {/* Brand Logo Link */}
        <Link 
          to="/" 
          className="flex items-center gap-2 transition-transform duration-200 active:scale-95"
        >
          <img 
            src="/logo.png" 
            alt="KaamEasy Logo" 
            className="h-9 w-auto object-contain" 
            onError={(e) => {
              // Fail-safe text-brand fallback if the image isn't saved yet
              e.target.style.display = 'none'
              e.target.nextSibling.style.display = 'flex'
            }}
          />
          <span className="hidden items-center gap-1.5 text-xl font-black tracking-tight text-indigo-900 sm:flex">
            KaamEasy <Sparkles className="h-4 w-4 text-emerald-500 animate-pulse" />
          </span>
        </Link>

        {/* Dynamic Navigation & User Settings */}
        <nav className="flex items-center gap-2 sm:gap-4">
          {user && (
            <Link
              to="/my-bookings"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                isActive('/my-bookings')
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span className="hidden md:inline">Bookings</span>
            </Link>
          )}

          {(profile?.role === 'technician' || profile?.role === 'admin') && (
            <Link
              to="/partner"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                isActive('/partner')
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'text-indigo-600 hover:bg-indigo-50'
              }`}
            >
              <User className="h-4 w-4" />
              <span>Partner</span>
            </Link>
          )}

          {profile?.role === 'admin' && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                isActive('/admin')
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'text-emerald-600 hover:bg-emerald-50'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          <div className="h-4 w-px bg-slate-200" />

          {user ? (
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-end text-right">
                <span className="text-xs font-bold text-slate-800 line-clamp-1 max-w-[100px] sm:max-w-[150px]">
                  {profile?.full_name || 'User'}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {profile?.role || 'Guest'}
                </span>
              </div>
              <button
                onClick={handleSignOut}
                aria-label="Sign Out"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-all hover:bg-rose-50 hover:text-rose-600 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4.5 py-2 text-sm font-bold text-white shadow-md shadow-indigo-100 transition-all hover:from-indigo-700 hover:to-indigo-800 hover:shadow-lg active:scale-95"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}