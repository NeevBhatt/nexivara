import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell, { StatusBadge } from '../components/PageShell'

export default function PatientDashboard() {
  const { user, profile } = useAuth()
  const [patientId, setPatientId] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Review modal state
  const [reviewModalAppt, setReviewModalAppt] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')

  useEffect(() => {
    async function loadPatientData() {
      try {
        setLoading(true)
        const { data: patData, error: patErr } = await supabase
          .from('patients')
          .select('id')
          .eq('profile_id', user.id)
          .single()

        if (patErr) throw patErr
        setPatientId(patData.id)

        const { data: apptData, error: apptErr } = await supabase
          .from('patient_appointment_history')
          .select('*')
          .eq('patient_id', patData.id)
          .order('appointment_date', { ascending: false })

        if (apptErr) throw apptErr
        setAppointments(apptData || [])

        const { data: notifData, error: notifErr } = await supabase
          .from('notifications')
          .select('*')
          .eq('profile_id', user.id)
          .order('created_at', { ascending: false })

        if (!notifErr) {
          setNotifications(notifData || [])
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (user) loadPatientData()
  }, [user])

  const handleCancelAppointment = async (appt) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return

    try {
      setActionLoading(true)
      setError('')
      setSuccess('')

      const { error: cancelErr } = await supabase
        .from('appointments')
        .update({ status: 'cancelled' })
        .eq('id', appt.appointment_id)

      if (cancelErr) throw cancelErr

      setAppointments(appointments.map(a =>
        a.appointment_id === appt.appointment_id ? { ...a, status: 'cancelled' } : a
      ))

      if (appt.doctor_profile_id) {
        await supabase.from('notifications').insert([
          {
            profile_id: appt.doctor_profile_id,
            title: 'Appointment Cancelled',
            message: `${profile?.full_name || 'A patient'} cancelled the appointment on ${appt.appointment_date} at ${appt.appointment_time}.`,
            type: 'appointment_cancelled'
          }
        ])
      }

      setSuccess('Appointment successfully cancelled.')
    } catch (err) {
      setError(err.message)
    } finally {
      setActionLoading(false)
    }
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!reviewModalAppt) return

    try {
      setActionLoading(true)
      setError('')
      setSuccess('')

      const { error: revErr } = await supabase.from('reviews').insert([
        {
          appointment_id: reviewModalAppt.appointment_id,
          doctor_id: reviewModalAppt.doctor_id,
          patient_id: patientId,
          rating: parseInt(rating),
          comment: comment.trim()
        }
      ])

      if (revErr) throw revErr

      setAppointments(appointments.map(a =>
        a.appointment_id === reviewModalAppt.appointment_id ? { ...a, has_review: true } : a
      ))

      setSuccess('Thank you! Your review has been submitted.')
      setReviewModalAppt(null)
      setComment('')
      setRating(5)
    } catch (err) {
      setError(err.message)
    } finally {
      setActionLoading(false)
    }
  }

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
  const upcomingCount = appointments.filter(a => a.status === 'pending' || a.status === 'confirmed').length
  const completedCount = appointments.filter(a => a.status === 'completed').length

  return (
    <PageShell
      title="Patient Dashboard"
      subtitle={`Welcome back, ${profile?.full_name || user?.email || 'Patient'}`}
      actions={
        <>
          <button
            onClick={() => {
              setShowNotifications(!showNotifications)
              if (!showNotifications && unreadCount > 0) markAllNotificationsRead()
            }}
            className="nx-btn-secondary border border-slate-200 bg-white"
          >
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                {unreadCount}
              </span>
            )}
          </button>
          <Link to="/patient/doctors" className="nx-btn-primary">
            Find Doctors
          </Link>
          <Link to="/patient/prescriptions" className="nx-btn-secondary bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/70">
            My Prescriptions
          </Link>
        </>
      }
    >
      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="nx-card p-6 border-l-4 border-l-teal-600">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Appointments</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{appointments.length}</p>
        </div>
        <div className="nx-card p-6 border-l-4 border-l-amber-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active / Upcoming</p>
          <p className="text-3xl font-bold text-amber-600 mt-2">{upcomingCount}</p>
        </div>
        <div className="nx-card p-6 border-l-4 border-l-sky-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Visits</p>
          <p className="text-3xl font-bold text-sky-600 mt-2">{completedCount}</p>
        </div>
      </div>

      {/* Notifications Dropdown Panel */}
      {showNotifications && (
        <div className="nx-card p-6 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Recent Notifications</h3>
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
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm">
          {success}
        </div>
      )}

      {/* Appointments Table */}
      <div className="nx-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">My Appointments</h2>
            <p className="text-xs text-slate-500 mt-0.5">Track scheduled visits, prescriptions, and reviews</p>
          </div>
        </div>

        {loading ? (
          <p className="text-slate-500 py-10 text-center text-sm">Loading appointments...</p>
        ) : appointments.length === 0 ? (
          <div className="text-center py-12 px-6">
            <p className="text-slate-500 mb-4 text-sm">You have no appointments booked yet.</p>
            <Link to="/patient/doctors" className="nx-btn-primary">
              Browse Doctors & Book
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Doctor</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Specialization</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date & Time</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Reason</th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {appointments.map((appt) => (
                  <tr key={appt.appointment_id} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-900 text-sm">{appt.doctor_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600 text-sm">{appt.specialization}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600 text-sm">
                      {appt.appointment_date} <span className="text-slate-400">•</span> {appt.appointment_time}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={appt.status} />
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm max-w-xs truncate">{appt.reason || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                      {(appt.status === 'pending' || appt.status === 'confirmed') && (
                        <button
                          onClick={() => handleCancelAppointment(appt)}
                          disabled={actionLoading}
                          className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}

                      {appt.status === 'completed' && !appt.has_review && (
                        <button
                          onClick={() => setReviewModalAppt(appt)}
                          className="text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
                        >
                          Leave Review
                        </button>
                      )}
                      {appt.status === 'completed' && appt.has_review && (
                        <span className="text-amber-600 text-xs font-semibold">★ Reviewed</span>
                      )}

                      {appt.has_prescription && (
                        <Link
                          to="/patient/prescriptions"
                          className="text-emerald-700 hover:text-emerald-900 font-semibold"
                        >
                          Prescription
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Leave Review Modal */}
      {reviewModalAppt && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="nx-card shadow-xl max-w-md w-full p-6 sm:p-7">
            <h3 className="text-lg font-bold text-slate-900">Review {reviewModalAppt.doctor_name}</h3>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Appointment on {reviewModalAppt.appointment_date} • {reviewModalAppt.specialization}
            </p>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="nx-label">Rating</label>
                <select
                  className="nx-input"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                >
                  <option value="5">⭐⭐⭐⭐⭐ 5 - Excellent</option>
                  <option value="4">⭐⭐⭐⭐ 4 - Very Good</option>
                  <option value="3">⭐⭐⭐ 3 - Good</option>
                  <option value="2">⭐⭐ 2 - Fair</option>
                  <option value="1">⭐ 1 - Poor</option>
                </select>
              </div>

              <div>
                <label className="nx-label">Feedback / Comment</label>
                <textarea
                  required
                  rows="3"
                  placeholder="Share your experience with this consultation..."
                  className="nx-input"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalAppt(null)}
                  className="nx-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="nx-btn-primary"
                >
                  {actionLoading ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  )
}
