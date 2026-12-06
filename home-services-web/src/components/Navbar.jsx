import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
    const { user, profile, signOut } = useAuth()
    const navigate = useNavigate()

    async function handleSignOut() {
        await signOut()
        navigate('/')
    }

    return (
        <header className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-xs">
            <div className="mx-auto flex max-w-5xl items-center justify-between">
                <Link to="/" className="text-xl font-bold tracking-tight text-slate-900">
                    KaamEasy
                </Link>

                <nav className="flex items-center gap-4 text-sm font-medium">
                    {user && (
                        <Link to="/my-bookings" className="text-slate-600 hover:text-slate-900">
                            My Bookings
                        </Link>
                    )}

                    {(profile?.role === 'technician' || profile?.role === 'admin') && (
                        <Link to="/partner" className="text-indigo-600 hover:text-indigo-800">
                            Partner Portal
                        </Link>
                    )}

                    {profile?.role === 'admin' && (
                        <Link to="/admin" className="text-emerald-600 hover:text-emerald-800">
                            Admin Panel
                        </Link>
                    )}

                    {user ? (
                        <div className="flex items-center gap-3">
                            <span className="hidden text-slate-500 sm:inline">
                                Hi, {profile?.full_name || 'User'}
                            </span>
                            <button
                                onClick={handleSignOut}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-100"
                            >
                                Sign Out
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="rounded-lg bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
                        >
                            Sign In
                        </Link>
                    )}
                </nav>
            </div>
        </header>
    )
}