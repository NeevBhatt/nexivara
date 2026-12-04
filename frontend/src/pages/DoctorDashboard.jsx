import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell from '../components/PageShell'

export default function DoctorDashboard() {
  const { user, profile } = useAuth()
  const [summary, setSummary] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDoctorData() {
      try {
        setLoading(true)
        const { data: docData, error: docErr } = await supabase
          .from('doctors')
          .select('id')
          .eq('profile_id', user.id)
          .single()

        if (docErr) throw docErr

        const [sumRes, notifRes] = await Promise.all([
          supabase.from('doctor_appointment_summary').select('*').eq('doctor_id', docData.id).single(),
          supabase.from('notifications').select('*').eq('profile_id', user.id).order('created_at', { ascending: false })
        ])

        if (sumRes.error && sumRes.error.code !== 'PGRST116') throw sumRes.error
        setSummary(sumRes.data)
        setNotifications(notifRes.data || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (user) loadDoctorData()
  }, [user])

  const markAllNotificationsRead = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('profile_id', user.id)

      if (!error) {
        setNotifications(notifications.map(n => ({ ...n, is_read: true })))
      }
    } catch (err) {
      console.error('Error marking notifications as read:', err)
    }
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <PageShell
      title="Doctor Dashboard"
      subtitle={`Welcome, ${profile?.full_name || user?.email || 'Doctor'}`}
      actions={
        <>
          <button
            onClick={() => {
              setShowNotifications(!showNotifications)
              if (!showNotifications && unreadCount > 0) markAllNotificationsRead()
            }}
            className="nx-btn-secondary border border-slate-200 bg-white"
          >
            <span>Alerts</span>
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                {unreadCount}
              </span>
            )}
          </button>
          <Link to="/doctor/schedule" className="nx-btn-secondary border border-slate-200 bg-white">
            Manage Schedule
          </Link>
          <Link to="/doctor/appointments" className="nx-btn-primary">
            View Appointments
          </Link>
        </>
      }
    >
      {/* Notifications Panel */}
      {showNotifications && (
        <div className="nx-card p-6 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Recent Notifications & Bookings</h3>
            <button
              onClick={() => setShowNotifications(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close ✕
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">No notifications yet.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {notifications.map(notif => (
                <div
                  key={notif.id}
                  className={`p-4 rounded-xl text-sm border ${
                    notif.is_read
                      ? 'bg-slate-50 border-slate-100 text-slate-600'
                      : 'bg-teal-50/70 border-teal-200 text-slate-900'
                  }`}
                >
                  <p className="font-semibold">{notif.title}</p>
                  <p className="text-xs mt-1 leading-relaxed">{notif.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">{new Date(notif.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="nx-card p-10 text-center text-slate-500 text-sm">Loading dashboard...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="nx-card p-6 border-l-4 border-l-teal-600">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Appointments</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{summary?.total_appointments || 0}</p>
            </div>
            <div className="nx-card p-6 border-l-4 border-l-amber-500">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Requests</p>
              <p className="text-3xl font-bold text-amber-600 mt-2">{summary?.pending_appointments || 0}</p>
            </div>
            <div className="nx-card p-6 border-l-4 border-l-emerald-500">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Visits</p>
              <p className="text-3xl font-bold text-emerald-600 mt-2">{summary?.completed_appointments || 0}</p>
            </div>
            <div className="nx-card p-6 border-l-4 border-l-sky-500">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Average Rating</p>
              <p className="text-3xl font-bold text-sky-600 mt-2">★ {summary?.average_rating || '0.00'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="nx-card p-6 sm:p-7 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Manage Patient Queue</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Confirm or decline incoming booking requests, mark visits complete, and issue prescriptions.
                </p>
              </div>
              <div>
                <Link to="/doctor/appointments" className="nx-btn-primary">
                  Open Appointments Queue
                </Link>
              </div>
            </div>

            <div className="nx-card p-6 sm:p-7 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Weekly Clinic Hours</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Keep your weekly availability slots updated so patients can book open clinic times.
                </p>
              </div>
              <div>
                <Link to="/doctor/schedule" className="nx-btn-secondary border border-slate-200 bg-white">
                  Configure Weekly Schedule
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </PageShell>
  )
}
