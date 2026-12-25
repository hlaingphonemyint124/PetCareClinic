import { createClient } from '@supabase/supabase-js'

const supabaseUrl     = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('[Supabase] Missing env vars. Check your .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession:     true,
    autoRefreshToken:   true,
    detectSessionInUrl: true,
    storage:            typeof window !== 'undefined' ? window.localStorage : undefined,
  },
  global: {
    // Hard request timeout — never hang forever
    fetch: (...args) => {
      const controller = new AbortController()
      const id = setTimeout(() => controller.abort(new Error('Server took too long to respond.')), 15000)
      return fetch(args[0], { ...args[1], signal: controller.signal })
        .finally(() => clearTimeout(id))
    },
  },
})
