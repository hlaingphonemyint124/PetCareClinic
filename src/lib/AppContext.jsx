import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from './supabase'

const AppContext = createContext(null)

const LS_KEY = 'mpc_user_v2'
function saveUser(u)    { try { localStorage.setItem(LS_KEY, JSON.stringify(u))  } catch (_) {} }
function clearUser()    { try { localStorage.removeItem(LS_KEY) }                 catch (_) {} }
function loadCachedUser() {
  try { const s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null } catch { return null }
}

async function fetchProfile(authUser) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await supabase.from('users').select('*').eq('id', authUser.id).single()
      .then(r => r, error => ({ error }))
    if (!error && data) return data
  }
  const cached = loadCachedUser()
  return cached?.id === authUser.id ? cached : null
}

export function AppProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)
  // sessionReady: true once we've confirmed the Supabase JWT is attached
  const [sessionReady, setSessionReady] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    let finished    = false

    const finish = (u) => {
      if (!mounted.current || finished) return
      finished = true
      if (u) { saveUser(u); setUser(u) }
      setLoading(false)
      // Small delay to let Supabase attach JWT before RLS queries fire
      setTimeout(() => { if (mounted.current) setSessionReady(true) }, 150)
    }

    // Hard 6-second guarantee
    const guard = setTimeout(() => {
      if (!finished) {
        console.warn('[Auth] Timeout — restoring from cache')
        finish(loadCachedUser())
      }
    }, 6000)

    const boot = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        if (!error && session?.user) {
          const profile = await fetchProfile(session.user)
          clearTimeout(guard)
          finish(profile)
          return
        }
      } catch (e) {
        console.warn('[Auth] getSession failed:', e?.message)
      }
      clearTimeout(guard)
      clearUser()
      finish(null)
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        clearUser()
        setUser(null)
        setLoading(false)
        setSessionReady(false)
        return
      }
      if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session?.user) {
        setTimeout(async () => {
          const profile = await fetchProfile(session.user)
          if (!mounted.current || !profile) return
          saveUser(profile)
          setUser(profile)
          setLoading(false)
          setSessionReady(true)
        }, 0)
      }
    })

    boot()
    return () => {
      mounted.current = false
      clearTimeout(guard)
      subscription.unsubscribe()
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const emailLower = email.trim().toLowerCase()
    try {
      const result = await Promise.race([
        supabase.auth.signInWithPassword({ email: emailLower, password }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000)),
      ])
      const { data, error } = result
      if (error) {
        if (error.message?.toLowerCase().includes('invalid login')) {
          return { success: false, error: 'Wrong email or password.' }
        }
        throw new Error(error.message)
      }
      if (data?.user) {
        const profile = await fetchProfile(data.user)
        if (!profile) return { success: false, error: 'Signed in, but your profile could not load. Please try again.' }
        saveUser(profile)
        setUser(profile)
        setLoading(false)
        setTimeout(() => setSessionReady(true), 150)
        return { success: true, user: profile }
      }
    } catch (e) {
      if (e.message !== 'timeout' && !e.message?.includes('fetch')) {
        return { success: false, error: e.message || 'Login failed.' }
      }
      return { success: false, error: 'Cannot reach the server. Please try again.' }
    }
    return { success: false, error: 'Login failed.' }
  }, [])

  const register = useCallback(async (name, email, password, phone) => {
    try {
      const { data, error } = await Promise.race([
        supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { name: name.trim(), phone, role: 'owner' } },
        }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000)),
      ])
      if (error) return { success: false, error: error.message }
      if (data?.user?.identities?.length === 0) {
        return { success: false, error: 'This email is already registered. Please sign in.' }
      }
      if (data?.user) {
        return { success: true, message: 'Account created! Check your email to confirm, then sign in.' }
      }
    } catch (e) {
      console.warn('[Auth] Register error:', e?.message)
    }
    return { success: false, error: 'Signup failed — please try again.' }
  }, [])

  const logout = useCallback(async () => {
    clearUser()
    setUser(null)
    setSessionReady(false)
    try { await supabase.auth.signOut() } catch (_) {}
  }, [])

  const getDashboardPath = useCallback((role) => ({
    owner:        '/dashboard/owner',
    vet:          '/dashboard/vet',
    receptionist: '/dashboard/reception',
    admin:        '/dashboard/admin',
  }[role] || '/dashboard/owner'), [])

  return (
    <AppContext.Provider value={{ user, setUser, loading, sessionReady, login, register, logout, getDashboardPath }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be inside AppProvider')
  return ctx
}
