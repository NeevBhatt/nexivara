import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import PageShell from '../components/PageShell'

export default function DoctorSearch() {
  const [doctors, setDoctors] = useState([])
  const [specializations, setSpecializations] = useState([])
  const [selectedSpecialization, setSelectedSpecialization] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        const [specRes, docRes] = await Promise.all([
          supabase.from('specializations').select('*'),
          supabase.from('doctor_appointment_summary').select('*')
        ])

        if (specRes.error) throw specRes.error
        if (docRes.error) throw docRes.error

        setSpecializations(specRes.data || [])
        setDoctors(docRes.data || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const filteredDoctors = doctors.filter(doc => {
    const matchesSpec = selectedSpecialization ? doc.specialization === selectedSpecialization : true
    const nameMatch = doc.doctor_name ? doc.doctor_name.toLowerCase().includes(searchTerm.toLowerCase()) : false
    const qualMatch = doc.qualification ? doc.qualification.toLowerCase().includes(searchTerm.toLowerCase()) : false
    const matchesSearch = searchTerm ? (nameMatch || qualMatch) : true
    return matchesSpec && matchesSearch
  })

  return (
    <PageShell
      title="Find Doctors"
      subtitle="Search and filter verified healthcare specialists"
      actions={
        <Link to="/patient/dashboard" className="nx-btn-secondary border border-slate-200 bg-white">
          ← Back to Dashboard
        </Link>
      }
    >
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      <div className="nx-card p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="Search by doctor name or qualification..."
            className="nx-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div>
          <select
            className="nx-input"
            value={selectedSpecialization}
            onChange={(e) => setSelectedSpecialization(e.target.value)}
          >
            <option value="">All Specializations</option>
            {specializations.map(spec => (
              <option key={spec.id} value={spec.name}>{spec.name}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="nx-card p-10 text-center text-slate-500 text-sm">Loading doctors...</div>
      ) : filteredDoctors.length === 0 ? (
        <div className="nx-card p-12 text-center">
          <p className="text-slate-500 text-sm">No doctors found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map(doc => (
            <div key={doc.doctor_id} className="nx-card p-6 flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{doc.doctor_name}</h3>
                    <p className="text-teal-700 font-semibold text-sm mt-0.5">{doc.specialization}</p>
                  </div>
                  {doc.is_verified && (
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-2.5 py-1 rounded-full font-semibold shrink-0">
                      Verified
                    </span>
                  )}
                </div>

                <p className="text-slate-600 text-sm mb-4">{doc.qualification} • {doc.experience} yrs exp</p>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 mb-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">Fee</p>
                    <p className="text-base font-bold text-slate-900">${doc.consultation_fee}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">Rating</p>
                    <p className="text-sm font-semibold text-amber-600">
                      ★ {doc.average_rating} <span className="text-slate-400 font-normal">({doc.total_reviews})</span>
                    </p>
                  </div>
                </div>
              </div>

              <Link
                to={`/patient/doctor/${doc.doctor_id}`}
                className="nx-btn-primary w-full"
              >
                View Profile & Book
              </Link>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  )
}
