import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function StatusBadge({ status }) {
  const styles = {
    confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    completed: 'bg-sky-50 text-sky-700 border-sky-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    unverified: 'bg-amber-50 text-amber-700 border-amber-200'
  }

  const key = (status || '').toLowerCase()
  const cls = styles[key] || 'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <span className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full border capitalize ${cls}`}>
      {status}
    </span>
  )
}

export default function PageShell({ title, subtitle, actions, children, maxWidth = 'max-w-7xl' }) {
  const { user, profile, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const role = profile?.role

  const navItems =
    role === 'patient'
      ? [
          { label: 'Dashboard', to: '/patient/dashboard' },
          { label: 'Find Doctors', to: '/patient/doctors' },
          { label: 'Prescriptions', to: '/patient/prescriptions' }
        ]
      : role === 'doctor'
        ? [
            { label: 'Dashboard', to: '/doctor/dashboard' },
            { label: 'Appointments', to: '/doctor/appointments' },
            { label: 'Schedule', to: '/doctor/schedule' }
          ]
        : role === 'admin'
          ? [
              { label: 'Admin Console', to: '/admin/dashboard' },
              { label: 'Home', to: '/' }
            ]
          : []

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className={`${maxWidth} mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4`}>
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg tracking-tight">
              <span className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center text-base shadow-xs">
                +
              </span>
              <span>Nexivara</span>
            </Link>

            {navItems.length > 0 && (
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const active = location.pathname === item.to
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                        active
                          ? 'bg-teal-50 text-teal-700 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100/80 border border-slate-200/60">
                <span className="text-xs font-semibold text-slate-800 truncate max-w-[140px]">
                  {profile?.full_name || user.email}
                </span>
                {role && (
                  <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-teal-600/10 text-teal-700">
                    {role}
                  </span>
                )}
              </div>
            )}
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Mobile Nav Bar */}
        {navItems.length > 0 && (
          <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
            {navItems.map((item) => {
              const active = location.pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    active ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className={`flex-1 w-full ${maxWidth} mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6`}>
        {(title || actions) && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
            <div>
              {title && <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{title}</h1>}
              {subtitle && <p className="text-sm sm:text-base text-slate-600 mt-1">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
        )}

        {children}
      </main>
    </div>
  )
}
