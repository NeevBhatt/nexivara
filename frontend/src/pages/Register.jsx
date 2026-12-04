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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Register for Nexivara</h2>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 p-3 rounded-md mb-4 text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <input
              type="text"
              required
              autoComplete="name"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input
              type="text"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
          </div>

          {role === 'doctor' && (
            <div className="space-y-4 border-t pt-4 mt-4">
              <h3 className="text-md font-semibold text-gray-800">Doctor Details</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700">Specialization</label>
                <select
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                  value={specializationId}
                  onChange={(e) => setSpecializationId(e.target.value)}
                >
                  {specializations.map((spec) => (
                    <option key={spec.id} value={spec.id}>{spec.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Qualification</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MBBS, MD"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Experience (Years)</label>
                <input
                  type="number"
                  required
                  min="0"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Consultation Fee ($)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
          >
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm">
          <span className="text-gray-600">Already have an account? </span>
          <Link to="/login" className="text-blue-600 hover:underline">Login</Link>
        </div>
        <Link to="/" className="block mt-4 text-gray-500 text-center text-sm hover:underline">
          Back to Home
        </Link>
      </div>
    </div>
  )
}
