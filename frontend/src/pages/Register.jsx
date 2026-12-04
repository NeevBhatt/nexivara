import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase, formatAuthError, isSupabaseConfigured } from '../lib/supabase'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('patient')

  // Doctor specific fields
  const [specializations, setSpecializations] = useState([])
  const [specializationId, setSpecializationId] = useState('')
  const [qualification, setQualification] = useState('')
  const [experience, setExperience] = useState('')
  const [consultationFee, setConsultationFee] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUp, refreshProfile } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (role !== 'doctor') return

    let active = true
    supabase
      .from('specializations')
      .select('*')
      .order('name')
      .then(({ data, error: specErr }) => {
        if (!active) return
        if (specErr) {
          setError(formatAuthError(specErr))
          return
        }
        if (data) {
          setSpecializations(data)
          if (data.length > 0) setSpecializationId((prev) => prev || data[0].id)
        }
      })

    return () => {
      active = false
    }
  }, [role])

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!isSupabaseConfigured) {
      setError('Supabase environment variables are not configured for this deployment.')
      return
    }

    const cleanName = fullName.trim()
    const cleanEmail = email.trim()
    const cleanPhone = phone.trim()

    if (!cleanName) {
      setError('Please enter your full name.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (role === 'doctor' && !specializationId) {
      setError('Please select a valid specialization.')
      return
    }

    setLoading(true)

    try {
      const doctorMetadata =
        role === 'doctor'
          ? {
              specialization_id: specializationId,
              qualification: qualification.trim(),
              experience: parseInt(experience, 10) || 0,
              consultation_fee: parseFloat(consultationFee) || 0
            }
          : {}

      // 1. Sign up auth user with metadata (also supports DB trigger & email confirmation)
      const { data: authData, error: authError } = await signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            phone: cleanPhone || null,
            role,
            ...doctorMetadata
          }
        }
      })
      if (authError) throw authError

      // Supabase returns empty identities when email already exists with confirmation ON
      if (authData?.user?.identities && authData.user.identities.length === 0) {
        throw new Error('An account with this email already exists. Please login instead.')
      }

      const userId = authData.user?.id
      if (!userId) throw new Error('User creation failed')

      // 2. If email confirmation is required, session is null — DB trigger handles provisioning
      if (!authData.session) {
        setSuccess(
          'Registration successful! Please check your email inbox to confirm your account, then return to Login.'
        )
        setPassword('')
        return
      }

      // 3. Session is active: ensure profile + role-specific record exist (fallback if DB trigger is absent)
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle()

      if (!existingProfile) {
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: userId,
            email: cleanEmail,
            full_name: cleanName,
            phone: cleanPhone || null,
            role
          }
        ])
        if (profileError && profileError.code !== '23505') throw profileError
      }

      if (role === 'patient') {
        const { data: existingPatient } = await supabase
          .from('patients')
          .select('id')
          .eq('profile_id', userId)
          .maybeSingle()

        if (!existingPatient) {
          const { error: patientError } = await supabase
            .from('patients')
            .insert([{ profile_id: userId }])
          if (patientError && patientError.code !== '23505') throw patientError
        }
      } else if (role === 'doctor') {
        const { data: existingDoctor } = await supabase
          .from('doctors')
          .select('id')
          .eq('profile_id', userId)
          .maybeSingle()

        if (!existingDoctor) {
          const { error: doctorError } = await supabase.from('doctors').insert([
            {
              profile_id: userId,
              specialization_id: specializationId,
              qualification: qualification.trim(),
              experience: parseInt(experience, 10) || 0,
              consultation_fee: parseFloat(consultationFee) || 0
            }
          ])
          if (doctorError && doctorError.code !== '23505') throw doctorError
        }
      }

      await refreshProfile(authData.user)
      navigate('/')
    } catch (err) {
      setError(formatAuthError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/60 via-slate-50 to-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-xl w-full nx-card p-8 sm:p-10 shadow-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-600 text-white font-bold text-xl shadow-xs mb-4">
            +
          </Link>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Create your Nexivara account</h2>
          <p className="text-sm text-slate-600 mt-1.5">Register as a patient or healthcare specialist</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl mb-6 text-sm leading-relaxed">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl mb-6 text-sm leading-relaxed">
            {success}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="nx-label">Full Name</label>
              <input
                type="text"
                required
                autoComplete="name"
                placeholder="John Smith"
                className="nx-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label className="nx-label">Phone Number</label>
              <input
                type="text"
                placeholder="+1-555-0100"
                className="nx-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="nx-label">Email Address</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="name@example.com"
                className="nx-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="nx-label">Password</label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="At least 6 characters"
                className="nx-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="nx-label">Account Role</label>
            <select
              className="nx-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
          </div>

          {role === 'doctor' && (
            <div className="space-y-4 border-t border-slate-200 pt-5 mt-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Doctor Credentials</h3>
                <p className="text-xs text-slate-500 mt-0.5">Provide your medical specialization and practice details</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="nx-label">Specialization</label>
                  <select
                    className="nx-input"
                    value={specializationId}
                    onChange={(e) => setSpecializationId(e.target.value)}
                  >
                    {specializations.map((spec) => (
                      <option key={spec.id} value={spec.id}>{spec.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="nx-label">Qualification</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MBBS, MD"
                    className="nx-input"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="nx-label">Experience (Years)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="5"
                    className="nx-input"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </div>
                <div>
                  <label className="nx-label">Consultation Fee ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="500.00"
                    className="nx-input"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="nx-btn-primary w-full py-3 mt-2"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-7 pt-6 border-t border-slate-100 text-center space-y-3 text-sm">
          <p className="text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-700 font-semibold hover:underline">
              Sign In
            </Link>
          </p>
          <Link to="/" className="inline-block text-slate-500 hover:text-slate-800 hover:underline text-xs font-medium">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
