import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell, { StatusBadge } from '../components/PageShell'

export default function DoctorAppointments() {
  const { user, profile } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadAppointments() {
      try {
        setLoading(true)
        const { data: docData, error: docErr } = await supabase
          .from('doctors')
          .select('id')
          .eq('profile_id', user.id)
          .single()

        if (docErr) throw docErr

        const { data: apptData, error: apptErr } = await supabase
          .from('patient_appointment_history')
          .select('*')
          .eq('doctor_id', docData.id)
          .order('appointment_date', { ascending: false })

        if (apptErr) throw apptErr
        setAppointments(apptData || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    if (user) loadAppointments()
  }, [user])

  const updateStatus = async (appt, newStatus) => {
    try {
      setError('')
      setSuccess('')
      const { error } = await supabase
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', appt.appointment_id)

      if (error) throw error

      setAppointments(appointments.map(a =>
        a.appointment_id === appt.appointment_id ? { ...a, status: newStatus } : a
      ))

      if (appt.patient_profile_id) {
        await supabase.from('notifications').insert([
          {
            profile_id: appt.patient_profile_id,
            title: `Appointment ${newStatus.toUpperCase()}`,
            message: `Dr. ${profile?.full_name || 'Your doctor'} has marked your appointment on ${appt.appointment_date} at ${appt.appointment_time} as ${newStatus}.`,
            type: `appointment_${newStatus}`
          }
        ])
      }

      setSuccess(`Appointment status successfully updated to ${newStatus}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredAppointments = statusFilter
    ? appointments.filter(a => a.status === statusFilter)
    : appointments

  return (
    <PageShell
      title="Doctor Appointments"
      subtitle="Review and manage patient bookings and issue prescriptions"
      actions={
        <Link to="/doctor/dashboard" className="nx-btn-secondary border border-slate-200 bg-white">
          ← Back to Dashboard
        </Link>
      }
    >
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">{error}</div>}
      {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm">{success}</div>}

      <div className="nx-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Appointment Requests</h2>
            <p className="text-xs text-slate-500 mt-0.5">Filter by status to focus on pending or active visits</p>
          </div>
          <select
            className="nx-input sm:w-52"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <p className="text-center py-10 text-slate-500 text-sm">Loading appointments...</p>
        ) : filteredAppointments.length === 0 ? (
          <p className="text-center py-10 text-slate-500 text-sm">No appointments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Patient Name</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date & Time</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Reason</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredAppointments.map((appt) => (
                  <tr key={appt.appointment_id} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-900 text-sm">{appt.patient_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600 text-sm">
                      {appt.appointment_date} <span className="text-slate-400">•</span> {appt.appointment_time}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm max-w-xs truncate">{appt.reason || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={appt.status} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                      {appt.status === 'pending' && (
                        <>
                          <button
                            onClick={() => updateStatus(appt, 'confirmed')}
                            className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => updateStatus(appt, 'rejected')}
                            className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {appt.status === 'confirmed' && (
                        <button
                          onClick={() => updateStatus(appt, 'completed')}
                          className="text-sky-700 hover:text-sky-900 font-semibold cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {(appt.status === 'confirmed' || appt.status === 'completed') && !appt.has_prescription && (
                        <Link
                          to={`/doctor/prescription/new?appointmentId=${appt.appointment_id}&patientId=${appt.patient_id}`}
                          className="text-teal-700 hover:text-teal-900 font-semibold"
                        >
                          + Prescription
                        </Link>
                      )}
                      {appt.has_prescription && (
                        <span className="text-emerald-700 text-xs font-semibold">
                          Rx Issued ✓
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageShell>
  )
}
