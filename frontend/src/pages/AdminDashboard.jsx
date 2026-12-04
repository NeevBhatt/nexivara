import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import PageShell, { StatusBadge } from '../components/PageShell'

export default function AdminDashboard() {
  const { user, profile } = useAuth()

  const [activeTab, setActiveTab] = useState('doctors')
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    pendingDoctors: 0
  })
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [specializations, setSpecializations] = useState([])
  const [medicines, setMedicines] = useState([])

  // New Specialization Form
  const [newSpecName, setNewSpecName] = useState('')
  const [newSpecDesc, setNewSpecDesc] = useState('')

  // New Medicine Form
  const [newMedName, setNewMedName] = useState('')
  const [newMedGeneric, setNewMedGeneric] = useState('')
  const [newMedType, setNewMedType] = useState('tablet')
  const [newMedDesc, setNewMedDesc] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadAdminData() {
      try {
        setLoading(true)
        const [
          profilesRes,
          patientsRes,
          doctorsRes,
          appointmentsRes,
          specRes,
          medRes
        ] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('patients').select('id', { count: 'exact', head: true }),
          supabase.from('doctors').select('id, is_verified, qualification, experience, consultation_fee, profiles(full_name, email, phone), specializations(name)', { count: 'exact' }),
          supabase.from('appointments').select('id, appointment_date, appointment_time, status, reason, patients(profiles(full_name)), doctors(profiles(full_name))'),
          supabase.from('specializations').select('*').order('name'),
          supabase.from('medicines').select('*').order('name')
        ])

        const allDocs = doctorsRes.data || []
        const pendingCount = allDocs.filter(d => !d.is_verified).length

        setStats({
          totalUsers: profilesRes.count || 0,
          totalPatients: patientsRes.count || 0,
          totalDoctors: doctorsRes.count || 0,
          totalAppointments: appointmentsRes.data?.length || 0,
          pendingDoctors: pendingCount
        })

        setDoctors(allDocs)
        setAppointments(appointmentsRes.data || [])
        setSpecializations(specRes.data || [])
        setMedicines(medRes.data || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (user) loadAdminData()
  }, [user])

  const toggleVerification = async (doctorId, currentStatus) => {
    try {
      setError('')
      setSuccess('')
      const { error } = await supabase
        .from('doctors')
        .update({ is_verified: !currentStatus })
        .eq('id', doctorId)

      if (error) throw error

      const updated = doctors.map(d => d.id === doctorId ? { ...d, is_verified: !currentStatus } : d)
      setDoctors(updated)
      setStats(prev => ({ ...prev, pendingDoctors: updated.filter(d => !d.is_verified).length }))
      setSuccess('Doctor verification status updated successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleAddSpecialization = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const { data, error } = await supabase
        .from('specializations')
        .insert([{ name: newSpecName.trim(), description: newSpecDesc.trim() }])
        .select()
        .single()

      if (error) throw error
      setSpecializations([...specializations, data])
      setNewSpecName('')
      setNewSpecDesc('')
      setSuccess('Specialization added successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleAddMedicine = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const { data, error } = await supabase
        .from('medicines')
        .insert([{
          name: newMedName.trim(),
          generic_name: newMedGeneric.trim(),
          type: newMedType,
          description: newMedDesc.trim()
        }])
        .select()
        .single()

      if (error) throw error
      setMedicines([...medicines, data])
      setNewMedName('')
      setNewMedGeneric('')
      setNewMedDesc('')
      setSuccess('Medicine added successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <PageShell
      title="Admin Dashboard"
      subtitle={`System oversight and catalog management • Welcome back, ${profile?.full_name || 'Admin'}`}
    >
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">{error}</div>}
      {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm">{success}</div>}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
        <div className="nx-card p-5 border-l-4 border-l-teal-600">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Users</p>
          <p className="text-3xl font-bold text-slate-900 mt-1.5">{stats.totalUsers}</p>
        </div>
        <div className="nx-card p-5 border-l-4 border-l-sky-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Patients</p>
          <p className="text-3xl font-bold text-slate-900 mt-1.5">{stats.totalPatients}</p>
        </div>
        <div className="nx-card p-5 border-l-4 border-l-emerald-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Doctors</p>
          <p className="text-3xl font-bold text-slate-900 mt-1.5">{stats.totalDoctors}</p>
        </div>
        <div className="nx-card p-5 border-l-4 border-l-amber-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Appointments</p>
          <p className="text-3xl font-bold text-slate-900 mt-1.5">{stats.totalAppointments}</p>
        </div>
        <div className="nx-card p-5 border-l-4 border-l-violet-500 col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Doctors</p>
          <p className="text-3xl font-bold text-slate-900 mt-1.5">{stats.pendingDoctors}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="nx-card p-2 flex items-center gap-2 overflow-x-auto">
        {[
          { key: 'doctors', label: `Doctors (${doctors.length})` },
          { key: 'appointments', label: `Appointments (${appointments.length})` },
          { key: 'specializations', label: `Specializations (${specializations.length})` },
          { key: 'medicines', label: `Medicines (${medicines.length})` }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
              activeTab === tab.key
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Doctors */}
      {activeTab === 'doctors' && (
        <div className="nx-card overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Doctor Verification & Management</h2>
          </div>
          {loading ? (
            <p className="text-slate-500 py-8 text-center text-sm">Loading doctors...</p>
          ) : doctors.length === 0 ? (
            <p className="text-slate-500 py-8 text-center text-sm">No doctors registered in the system.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Doctor Name</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Specialization</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Qualification</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Fee</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {doctors.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 text-sm">{doc.profiles?.full_name || 'N/A'}</div>
                        <div className="text-xs text-slate-500">{doc.profiles?.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{doc.specializations?.name || 'General'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{doc.qualification} ({doc.experience} yrs)</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-800">${doc.consultation_fee}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={doc.is_verified ? 'verified' : 'unverified'} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => toggleVerification(doc.id, doc.is_verified)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                            doc.is_verified
                              ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {doc.is_verified ? 'Revoke' : 'Verify'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Appointments */}
      {activeTab === 'appointments' && (
        <div className="nx-card overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">System Appointments</h2>
          </div>
          {loading ? (
            <p className="text-slate-500 py-8 text-center text-sm">Loading appointments...</p>
          ) : appointments.length === 0 ? (
            <p className="text-slate-500 py-8 text-center text-sm">No appointments recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Patient</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Doctor</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date & Time</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Reason</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {appointments.map((appt) => (
                    <tr key={appt.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">
                        {appt.patients?.profiles?.full_name || 'Patient'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {appt.doctors?.profiles?.full_name || 'Doctor'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {appt.appointment_date} <span className="text-slate-400">•</span> {appt.appointment_time}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate">
                        {appt.reason || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Specializations */}
      {activeTab === 'specializations' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="nx-card p-6 md:col-span-1 h-fit">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Add Specialization</h2>
            <form onSubmit={handleAddSpecialization} className="space-y-4">
              <div>
                <label className="nx-label">Specialization Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cardiology"
                  className="nx-input"
                  value={newSpecName}
                  onChange={(e) => setNewSpecName(e.target.value)}
                />
              </div>
              <div>
                <label className="nx-label">Description</label>
                <textarea
                  rows="3"
                  placeholder="Brief description of the specialization..."
                  className="nx-input"
                  value={newSpecDesc}
                  onChange={(e) => setNewSpecDesc(e.target.value)}
                />
              </div>
              <button type="submit" className="nx-btn-primary w-full py-2.5">
                Add Specialization
              </button>
            </form>
          </div>
          <div className="nx-card p-6 md:col-span-2">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Current Specializations</h2>
            <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
              {specializations.map((spec) => (
                <div key={spec.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <p className="font-bold text-slate-900 text-sm">{spec.name}</p>
                  {spec.description && <p className="text-xs text-slate-600 mt-1">{spec.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Medicines */}
      {activeTab === 'medicines' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="nx-card p-6 md:col-span-1 h-fit">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Add Medicine</h2>
            <form onSubmit={handleAddMedicine} className="space-y-4">
              <div>
                <label className="nx-label">Brand Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amoxicillin"
                  className="nx-input"
                  value={newMedName}
                  onChange={(e) => setNewMedName(e.target.value)}
                />
              </div>
              <div>
                <label className="nx-label">Generic Name</label>
                <input
                  type="text"
                  placeholder="e.g. Amoxicillin Trihydrate"
                  className="nx-input"
                  value={newMedGeneric}
                  onChange={(e) => setNewMedGeneric(e.target.value)}
                />
              </div>
              <div>
                <label className="nx-label">Type</label>
                <select
                  className="nx-input"
                  value={newMedType}
                  onChange={(e) => setNewMedType(e.target.value)}
                >
                  <option value="tablet">Tablet</option>
                  <option value="capsule">Capsule</option>
                  <option value="syrup">Syrup</option>
                  <option value="injection">Injection</option>
                  <option value="drops">Drops</option>
                  <option value="ointment">Ointment</option>
                </select>
              </div>
              <div>
                <label className="nx-label">Description</label>
                <textarea
                  rows="2"
                  placeholder="Usage and indications..."
                  className="nx-input"
                  value={newMedDesc}
                  onChange={(e) => setNewMedDesc(e.target.value)}
                />
              </div>
              <button type="submit" className="nx-btn-primary w-full py-2.5">
                Add Medicine
              </button>
            </form>
          </div>
          <div className="nx-card p-6 md:col-span-2">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Medicine Formulary</h2>
            <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
              {medicines.map((med) => (
                <div key={med.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-start gap-4">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">
                      {med.name} <span className="text-xs text-slate-500 font-normal">({med.generic_name || 'N/A'})</span>
                    </p>
                    {med.description && <p className="text-xs text-slate-600 mt-1">{med.description}</p>}
                  </div>
                  <span className="bg-sky-50 text-sky-700 border border-sky-200 text-xs px-2.5 py-1 rounded-full uppercase font-semibold shrink-0">
                    {med.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
