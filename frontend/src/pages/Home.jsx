import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'

export default function Home() {
  const { user, profile, signOut, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="nx-card px-8 py-6 text-center">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading Nexivara...</p>
        </div>
      </div>
    )
  }

  const role = profile?.role
  const dashboardRoute = role ? `/${role}/dashboard` : null
  const roleLabel = role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User'

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/70 via-slate-50 to-white flex flex-col">
      {/* Header */}
      <header className="w-full border-b border-slate-200/70 bg-white/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center text-base shadow-xs">
              +
            </span>
            <span>Nexivara</span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                {dashboardRoute && (
                  <Link to={dashboardRoute} className="nx-btn-primary">
                    {roleLabel} Dashboard
                  </Link>
                )}
                <button
                  onClick={() => signOut()}
                  className="px-4 py-2 text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="nx-btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="nx-btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100/80 text-teal-800 text-xs font-bold tracking-wide uppercase">
              Smart Healthcare Platform
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Healthcare scheduling, prescriptions, and clinical care in one place.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Connect patients with verified specialists, prevent double-booked clinic slots, and manage digital prescriptions seamlessly across Patient, Doctor, and Admin portals.
            </p>

            {!user && (
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/login" className="nx-btn-primary px-6 py-3 text-base">
                  Sign In to Account
                </Link>
                <Link to="/register" className="nx-btn-secondary px-6 py-3 text-base bg-white border border-slate-300">
                  Create Patient / Doctor Account
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            {user ? (
              <div className="nx-card p-7 sm:p-8 space-y-5 shadow-md">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Signed In As</p>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">
                      {profile?.full_name || user.email}
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-teal-50 text-teal-700 border border-teal-200">
                    {roleLabel}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-slate-600">
                  <p><span className="font-semibold text-slate-800">Email:</span> {user.email}</p>
                  {profile?.phone && (
                    <p><span className="font-semibold text-slate-800">Phone:</span> {profile.phone}</p>
                  )}
                </div>

                <div className="pt-2 space-y-3">
                  {dashboardRoute && (
                    <Link to={dashboardRoute} className="nx-btn-primary w-full py-3">
                      Open {roleLabel} Dashboard
                    </Link>
                  )}
                  <button onClick={() => signOut()} className="nx-btn-danger w-full py-2.5">
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="nx-card p-7 sm:p-8 space-y-5 shadow-md">
                <h2 className="text-lg font-bold text-slate-900">Built for Every Role</h2>
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-sm font-bold text-slate-900">Patients</p>
                    <p className="text-xs text-slate-600 mt-1">Search specialists, book available time slots, view prescriptions, and submit reviews.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-sm font-bold text-slate-900">Doctors</p>
                    <p className="text-xs text-slate-600 mt-1">Configure weekly availability, approve appointments, and issue medicine prescriptions.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-sm font-bold text-slate-900">Administrators</p>
                    <p className="text-xs text-slate-600 mt-1">Verify doctor credentials, monitor appointments, and maintain clinic catalogs.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Feature Row */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="nx-card p-6 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-lg">
              01
            </div>
            <h3 className="text-base font-bold text-slate-900 pt-1">Zero Double-Booking</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Database-enforced slot uniqueness prevents scheduling conflicts for every specialist.
            </p>
          </div>
          <div className="nx-card p-6 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold text-lg">
              02
            </div>
            <h3 className="text-base font-bold text-slate-900 pt-1">Digital Prescriptions</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Structured medication dosage, frequency, duration, and instructions accessible anytime.
            </p>
          </div>
          <div className="nx-card p-6 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-lg">
              03
            </div>
            <h3 className="text-base font-bold text-slate-900 pt-1">Role-Protected Access</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Row-level security ensures patients, doctors, and admins only access authorized clinical data.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
