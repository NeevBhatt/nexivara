import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell from '../components/PageShell'

export default function DoctorSchedule() {
  const { user } = useAuth()
  const [doctorId, setDoctorId] = useState(null)
  const [schedules, setSchedules] = useState([])

  const [dayOfWeek, setDayOfWeek] = useState('1')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  useEffect(() => {
    async function loadSchedule() {
      try {
        setLoading(true)
        const { data: docData, error: docErr } = await supabase
          .from('doctors')
          .select('id')
          .eq('profile_id', user.id)
          .single()

        if (docErr) throw docErr
        setDoctorId(docData.id)

        const { data: schedData, error: schedErr } = await supabase
          .from('doctor_schedules')
          .select('*')
          .eq('doctor_id', docData.id)
          .order('day_of_week')

        if (schedErr) throw schedErr
        setSchedules(schedData || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    if (user) loadSchedule()
  }, [user])

  const handleAddSchedule = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      const { error: insErr } = await supabase.from('doctor_schedules').insert([
        {
          doctor_id: doctorId,
          day_of_week: parseInt(dayOfWeek),
          start_time: startTime,
          end_time: endTime,
          is_available: true
        }
      ])

      if (insErr) throw insErr

      setSuccess('Availability schedule added successfully!')
      const { data } = await supabase.from('doctor_schedules').select('*').eq('doctor_id', doctorId).order('day_of_week')
      setSchedules(data || [])
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = async (id) => {
    try {
      const { error } = await supabase.from('doctor_schedules').delete().eq('id', id)
      if (error) throw error
      setSchedules(schedules.filter(s => s.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <PageShell
      maxWidth="max-w-5xl"
      title="Manage Schedule"
      subtitle="Set and maintain your weekly clinic availability slots"
      actions={
        <Link to="/doctor/dashboard" className="nx-btn-secondary border border-slate-200 bg-white">
          ← Back to Dashboard
        </Link>
      }
    >
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">{error}</div>}
      {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm">{success}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="nx-card p-6 md:col-span-1 h-fit">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Add Schedule Slot</h2>
          <form onSubmit={handleAddSchedule} className="space-y-4">
            <div>
              <label className="nx-label">Day of Week</label>
              <select
                className="nx-input"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
              >
                {daysOfWeek.map((day, idx) => (
                  <option key={idx} value={idx}>{day}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="nx-label">Start Time</label>
              <input
                type="time"
                required
                className="nx-input"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className="nx-label">End Time</label>
              <input
                type="time"
                required
                className="nx-input"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
            <button type="submit" className="nx-btn-primary w-full py-2.5">
              Add Schedule
            </button>
          </form>
        </div>

        <div className="nx-card p-6 md:col-span-2">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Current Schedules</h2>
          {loading ? (
            <p className="text-slate-500 text-sm py-4">Loading schedules...</p>
          ) : schedules.length === 0 ? (
            <p className="text-slate-500 text-sm py-4">No schedule slots configured yet.</p>
          ) : (
            <div className="space-y-3">
              {schedules.map((sch) => (
                <div key={sch.id} className="flex justify-between items-center bg-slate-50 border border-slate-100 p-4 rounded-xl">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{daysOfWeek[sch.day_of_week]}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{sch.start_time} – {sch.end_time}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(sch.id)}
                    className="px-3 py-1.5 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-semibold hover:bg-rose-100 transition cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  )
}
