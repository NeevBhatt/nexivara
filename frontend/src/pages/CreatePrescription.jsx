import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell from '../components/PageShell'

export default function CreatePrescription() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const appointmentId = searchParams.get('appointmentId')
  const patientId = searchParams.get('patientId')

  const [doctorId, setDoctorId] = useState(null)
  const [medicines, setMedicines] = useState([])
  const [selectedMedicineId, setSelectedMedicineId] = useState('')

  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  const [dosage, setDosage] = useState('')
  const [frequency, setFrequency] = useState('')
  const [duration, setDuration] = useState('')
  const [instructions, setInstructions] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [docRes, medRes] = await Promise.all([
          supabase.from('doctors').select('id').eq('profile_id', user.id).single(),
          supabase.from('medicines').select('*')
        ])

        if (docRes.error) throw docRes.error
        if (medRes.error) throw medRes.error

        setDoctorId(docRes.data.id)
        setMedicines(medRes.data || [])
        if (medRes.data && medRes.data.length > 0) {
          setSelectedMedicineId(medRes.data[0].id)
        }
      } catch (err) {
        setError(err.message)
      }
    }
    if (user) loadInitialData()
  }, [user])

  const handleCreatePrescription = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (!appointmentId || !patientId) throw new Error('Missing appointment or patient reference')

      const { data: rxData, error: rxErr } = await supabase
        .from('prescriptions')
        .insert([
          {
            appointment_id: appointmentId,
            patient_id: patientId,
            doctor_id: doctorId,
            diagnosis,
            notes
          }
        ])
        .select()
        .single()

      if (rxErr) throw rxErr

      const { error: pmErr } = await supabase
        .from('prescription_medicines')
        .insert([
          {
            prescription_id: rxData.id,
            medicine_id: selectedMedicineId,
            dosage,
            frequency,
            duration,
            instructions
          }
        ])

      if (pmErr) throw pmErr

      await supabase
        .from('appointments')
        .update({ status: 'completed' })
        .eq('id', appointmentId)

      const { data: patRec } = await supabase
        .from('patients')
        .select('profile_id')
        .eq('id', patientId)
        .single()

      if (patRec?.profile_id) {
        await supabase.from('notifications').insert([
          {
            profile_id: patRec.profile_id,
            title: 'Prescription Issued',
            message: 'Your doctor has issued a new prescription. You can view details in My Prescriptions.',
            type: 'prescription_added'
          }
        ])
      }

      setSuccess('Prescription created successfully! Appointment marked as completed.')
      setTimeout(() => navigate('/doctor/appointments'), 1500)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell
      maxWidth="max-w-3xl"
      title="Create Prescription"
      subtitle="Document diagnosis and prescribe medication for the patient"
      actions={
        <Link to="/doctor/appointments" className="nx-btn-secondary border border-slate-200 bg-white">
          ← Back to Appointments
        </Link>
      }
    >
      <div className="nx-card p-6 sm:p-8">
        {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl mb-6 text-sm">{error}</div>}
        {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl mb-6 text-sm">{success}</div>}

        <form onSubmit={handleCreatePrescription} className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">Clinical Assessment</h2>
            <div>
              <label className="nx-label">Diagnosis</label>
              <input
                type="text"
                required
                className="nx-input"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Acute Bronchitis"
              />
            </div>
            <div>
              <label className="nx-label">Clinical Notes</label>
              <textarea
                rows="2"
                className="nx-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional advice or notes..."
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Medication Regimen</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="nx-label">Medicine</label>
                <select
                  className="nx-input"
                  value={selectedMedicineId}
                  onChange={(e) => setSelectedMedicineId(e.target.value)}
                >
                  {medicines.map((med) => (
                    <option key={med.id} value={med.id}>{med.name} ({med.type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="nx-label">Dosage</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 500mg"
                  className="nx-input"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                />
              </div>
              <div>
                <label className="nx-label">Frequency</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Twice daily"
                  className="nx-input"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                />
              </div>
              <div>
                <label className="nx-label">Duration</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 5 days"
                  className="nx-input"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="nx-label">Instructions</label>
              <input
                type="text"
                placeholder="e.g. Take after meals"
                className="nx-input"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="nx-btn-primary w-full py-3"
          >
            {loading ? 'Creating Prescription...' : 'Save & Issue Prescription'}
          </button>
        </form>
      </div>
    </PageShell>
  )
}
