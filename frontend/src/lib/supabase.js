import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key'

export const isSupabaseConfigured =
  Boolean(import.meta.env.VITE_SUPABASE_URL) &&
  Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY) &&
  !supabaseUrl.includes('placeholder')

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export function formatAuthError(err) {
  const msg = err?.message || 'An unexpected error occurred.'
  if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
    return 'Unable to reach the authentication server. Please verify your internet connection and ensure your Supabase project is active and configured.'
  }
  if (msg.includes('Database error querying schema')) {
    return 'Authentication schema error. Please run supabase/ALL_IN_ONE_SETUP.sql in your Supabase SQL Editor to repair auth users and identities.'
  }
  return msg
}
