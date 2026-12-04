import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const ensureProfileFromMetadata = useCallback(async (authUser) => {
    const meta = authUser?.user_metadata || {}
    const role = meta.role
    if (!authUser?.id || (role !== 'patient' && role !== 'doctor')) {
      return null
    }

    const { error: profileError } = await supabase.from('profiles').insert([
      {
        id: authUser.id,
        email: authUser.email,
        full_name: meta.full_name?.trim() || authUser.email?.split('@')[0] || 'User',
        phone: meta.phone?.trim() || null,
        role
      }
    ])

    // Ignore duplicate key error (23505) if trigger/registration created it concurrently
    if (profileError && profileError.code !== '23505') {
      throw profileError
    }

    if (role === 'patient') {
      const { error: patErr } = await supabase
        .from('patients')
        .insert([{ profile_id: authUser.id }])
      if (patErr && patErr.code !== '23505') {
        console.error('Error provisioning patient record:', patErr.message)
      }
    } else if (role === 'doctor' && meta.specialization_id) {
      const { error: docErr } = await supabase.from('doctors').insert([
        {
          profile_id: authUser.id,
          specialization_id: meta.specialization_id,
          qualification: meta.qualification?.trim() || 'MBBS',
          experience: parseInt(meta.experience, 10) || 0,
          consultation_fee: parseFloat(meta.consultation_fee) || 0
        }
      ])
      if (docErr && docErr.code !== '23505') {
        console.error('Error provisioning doctor record:', docErr.message)
      }
    }

    const { data: recoveredProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle()

    return recoveredProfile || null
  }, [])

  const fetchProfile = useCallback(async (authUserOrId) => {
    const userId = typeof authUserOrId === 'string' ? authUserOrId : authUserOrId?.id
    const authUser = typeof authUserOrId === 'object' ? authUserOrId : null

    if (!userId) {
      setProfile(null)
      setLoading(false)
      return null
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) throw error

      let resolved = data
      if (!resolved && authUser) {
        resolved = await ensureProfileFromMetadata(authUser)
      }

      setProfile(resolved)
      return resolved
    } catch (error) {
      console.error('Error fetching profile:', error.message)
      setProfile(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [ensureProfileFromMetadata])

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      const initialUser = session?.user ?? null
      setUser(initialUser)
      if (initialUser) fetchProfile(initialUser)
      else setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user ?? null
      setUser(currentUser)
      if (currentUser) {
        await fetchProfile(currentUser)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [fetchProfile])

  const signIn = async ({ email, password }) => {
    const res = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    })
    if (!res.error && res.data?.user) {
      setUser(res.data.user)
      await fetchProfile(res.data.user)
    }
    return res
  }

  const refreshProfile = async (targetUser = user) => {
    if (targetUser?.id) {
      return await fetchProfile(targetUser)
    }
    return null
  }

  const value = {
    signUp: (data) => supabase.auth.signUp(data),
    signIn,
    signOut: () => supabase.auth.signOut(),
    user,
    profile,
    loading,
    refreshProfile
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
