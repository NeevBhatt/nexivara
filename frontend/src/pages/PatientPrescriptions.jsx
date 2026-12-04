import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell from '../components/PageShell'

export default function PatientPrescriptions() {
  const { user } = useAuth()
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadPrescriptions() {
      try {
        setLoading(true)
        const { data: patData, error: patErr } = await supabase
          .from('patients')
          .select('id')
          .eq('profile_id', user.id)
          .single()

        if (patErr) throw patErr

        const { data: rxData, error: rxErr } = await supabase
          .from('prescription_details')
          .select('*')
          .eq('patient_id', patData.id)
          .order('prescription_date', { ascending: false })

        if (rxErr) throw rxErr
        setPrescriptions(rxData || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    if (user) loadPrescriptions()
  }, [user])

  return (
    <PageShell
      maxWidth="max-w-5xl"
      title="My Prescriptions"
      subtitle="View medical prescriptions and dosage instructions issued by your doctors"
      actions={
        <Link to="/patient/dashboard" className="nx-btn-secondary border border-slate-200 bg-white">
          ← Back to Dashboard
        </Link>
      }
    >
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">{error}</div>}

      {loading ? (
        <div className="nx-card p-10 text-center text-slate-500 text-sm">Loading prescriptions...</div>
      ) : prescriptions.length === 0 ? (
        <div className="nx-card p-12 text-center">
          <p className="text-slate-500 text-sm">No prescriptions found.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {prescriptions.map((rx) => (
            <div key={`${rx.prescription_id}-${rx.medicine_name}`} className="nx-card p-6 sm:p-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {rx.doctor_name} <span className="text-teal-700 font-medium text-sm">({rx.specialization})</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Appointment Date: {rx.appointment_date}</p>
                </div>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full self-start">
                  Issued: {new Date(rx.prescription_date).toLocaleDateString()}
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Diagnosis</p>
                <p className="text-slate-900 font-medium text-sm">{rx.diagnosis}</p>
                {rx.prescription_notes && (
                  <p className="text-slate-600 text-xs pt-1">Notes: {rx.prescription_notes}</p>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200/70 p-4 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm">
                    {rx.medicine_name} <span className="font-normal text-slate-500">({rx.generic_name})</span>
                  </span>
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-50 text-teal-700 border border-teal-200 uppercase">
                    {rx.medicine_type}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200/60">
                    <span className="text-slate-400 block">Dosage</span>
                    <span className="font-semibold text-slate-800">{rx.dosage}</span>
                  </div>
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200/60">
                    <span className="text-slate-400 block">Frequency</span>
                    <span className="font-semibold text-slate-800">{rx.frequency}</span>
                  </div>
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200/60">
                    <span className="text-slate-400 block">Duration</span>
                    <span className="font-semibold text-slate-800">{rx.duration}</span>
                  </div>
                </div>
                {rx.instructions && (
                  <p className="text-xs text-slate-600 pt-1">
                    <span className="font-semibold text-slate-700">Instructions:</span> {rx.instructions}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  )
}
