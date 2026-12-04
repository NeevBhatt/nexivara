import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { formatAuthError, isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    if (!isSupabaseConfigured) {
      setError('Supabase environment variables are not configured for this deployment.')
      return
    }

    setLoading(true)
    try {
      const { error: signInError } = await signIn({
        email: email.trim(),
        password
      })
      if (signInError) throw signInError
      navigate('/')
    } catch (err) {
      setError(formatAuthError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/60 via-slate-50 to-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full nx-card p-8 sm:p-10 shadow-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-600 text-white font-bold text-xl shadow-xs mb-4">
            +
          </Link>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome back</h2>
          <p className="text-sm text-slate-600 mt-1.5">Sign in to your Nexivara account</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl mb-6 text-sm leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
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
              autoComplete="current-password"
              placeholder="Enter your password"
              className="nx-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="nx-btn-primary w-full py-3 mt-2"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-7 pt-6 border-t border-slate-100 text-center space-y-3 text-sm">
          <p className="text-slate-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-teal-700 font-semibold hover:underline">
              Create an account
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
