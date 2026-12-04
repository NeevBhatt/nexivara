import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell from '../components/PageShell'

export default function DoctorProfile() {
  const { id } = useParams()
  const { user, profile } = useAuth()

  const [doctor, setDoctor] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [reviews, setReviews] = useState([])
  const [patientId, setPatientId] = useState(null)
  const [doctorProfileId, setDoctorProfileId] = useState(null)

  const [appointmentDate, setAppointmentDate] = useState('')
  const [appointmentTime, setAppointmentTime] = useState('')
  const [reason, setReason] = useState('')

  const [loading, setLoading] = useState(true)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadDoctorDetails() {
      try {
        setLoading(true)
        const [docRes, schedRes, patRes, revRes, docRec] = await Promise.all([
          supabase.from('doctor_appointment_summary').select('*').eq('doctor_id', id).single(),
          supabase.from('doctor_schedules').select('*').eq('doctor_id', id).eq('is_available', true),
          supabase.from('patients').select('id').eq('profile_id', user.id).single(),
          supabase.from('reviews').select('id, rating, comment, created_at, patients(profiles(full_name))').eq('doctor_id', id).order('created_at', { ascending: false }),
          supabase.from('doctors').select('profile_id').eq('id', id).single()
        ])

        if (docRes.error) throw docRes.error
        setDoctor(docRes.data)
        setSchedules(schedRes.data || [])
        if (patRes.data) setPatientId(patRes.data.id)
        setReviews(revRes.data || [])
        if (docRec.data) setDoctorProfileId(docRec.data.profile_id)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    if (id && user) loadDoctorDetails()
  }, [id, user])

  const handleBookAppointment = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setBookingLoading(true)

    try {
      if (!patientId) throw new Error('Patient profile not found for current user')

      const { error: bookErr } = await supabase.from('appointments').insert([
        {
          patient_id: patientId,
          doctor_id: id,
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          reason,
          status: 'pending'
        }
      ])

      if (bookErr) throw bookErr

      if (doctorProfileId) {
        await supabase.from('notifications').insert([
          {
            profile_id: doctorProfileId,
            title: 'New Appointment Request',
            message: `${profile?.full_name || 'A patient'} requested an appointment on ${appointmentDate} at ${appointmentTime}.`,
            type: 'appointment_booked'
          }
        ])
      }

      setSuccess('Appointment booked successfully! Status is pending confirmation from the doctor.')
      setAppointmentDate('')
      setAppointmentTime('')
      setReason('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBookingLoading(false)
    }
  }

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  if (loading) {
    return (
      <PageShell maxWidth="max-w-5xl">
        <div className="nx-card p-12 text-center text-slate-500 text-sm">Loading doctor profile...</div>
      </PageShell>
    )
  }

  if (!doctor) {
    return (
      <PageShell maxWidth="max-w-5xl">
        <div className="nx-card p-12 text-center space-y-4">
          <p className="text-slate-600 text-sm">Doctor not found.</p>
          <Link to="/patient/doctors" className="nx-btn-primary">Back to Doctor Search</Link>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell
      maxWidth="max-w-5xl"
      actions={
        <Link to="/patient/doctors" className="nx-btn-secondary border border-slate-200 bg-white">
          ← Back to Doctor Search
        </Link>
      }
    >
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">{error}</div>}
      {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm">{success}</div>}

      {/* Doctor Header Card */}
      <div className="nx-card p-7 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{doctor.doctor_name}</h1>
              {doctor.is_verified && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-2.5 py-1 rounded-full font-semibold">
                  Verified Specialist
                </span>
              )}
            </div>
            <p className="text-teal-700 font-semibold text-base">{doctor.specialization}</p>
            <p className="text-slate-600 text-sm">{doctor.qualification} • {doctor.experience} years experience</p>
            <p className="text-sm font-semibold text-amber-600 pt-1">
              ★ {doctor.average_rating} <span className="text-slate-500 font-normal">({doctor.total_reviews} reviews)</span>
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/70 rounded-2xl px-6 py-4 text-left sm:text-right shrink-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Consultation Fee</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">${doctor.consultation_fee}</p>
          </div>
        </div>
      </div>

      {/* Schedule + Booking Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="nx-card p-6 sm:p-7">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Available Schedules</h2>
          {schedules.length === 0 ? (
            <p className="text-slate-500 text-sm">No specific weekly availability listed.</p>
          ) : (
            <ul className="space-y-2.5">
              {schedules.map(sch => (
                <li key={sch.id} className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl flex justify-between items-center text-sm">
                  <span className="font-semibold text-slate-800">{daysOfWeek[sch.day_of_week]}</span>
                  <span className="text-slate-600 font-medium">{sch.start_time} - {sch.end_time}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="nx-card p-6 sm:p-7">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Book Appointment</h2>
          <form onSubmit={handleBookAppointment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="nx-label">Appointment Date</label>
                <input
                  type="date"
                  required
                  className="nx-input"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                />
              </div>
              <div>
                <label className="nx-label">Appointment Time</label>
                <input
                  type="time"
                  required
                  className="nx-input"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="nx-label">Reason for Visit</label>
              <textarea
                required
                rows="3"
                className="nx-input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe your symptoms or reason for visit..."
              />
            </div>
            <button
              type="submit"
              disabled={bookingLoading}
              className="nx-btn-primary w-full py-3"
            >
              {bookingLoading ? 'Booking...' : 'Book Appointment'}
            </button>
          </form>
        </div>
      </div>

      {/* Patient Reviews Section */}
      <div className="nx-card p-6 sm:p-7">
        <h2 className="text-lg font-bold text-slate-900 mb-5">Patient Reviews & Ratings</h2>
        {reviews.length === 0 ? (
          <p className="text-slate-500 text-sm">No reviews yet for this doctor.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map(rev => (
              <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-semibold text-slate-900 text-sm">
                    {rev.patients?.profiles?.full_name || 'Patient'}
                  </span>
                  <span className="text-amber-500 text-sm font-bold">
                    {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                  </span>
                </div>
                {rev.comment && <p className="text-slate-700 text-sm leading-relaxed">{rev.comment}</p>}
                <p className="text-[11px] text-slate-400 mt-2">{new Date(rev.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  )
}
