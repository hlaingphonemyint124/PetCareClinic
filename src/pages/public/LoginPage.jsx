import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, WifiOff } from 'lucide-react'
import { useApp } from '../../lib/AppContext'
import toast from 'react-hot-toast'
import AuthShell from '../../components/layout/AuthShell'

export function LoginPage() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPw,   setShowPw]   = useState(false)
  const [busy,     setBusy]     = useState(false)
  const [offline,  setOffline]  = useState(false)

  const { login, getDashboardPath, user } = useApp()
  const navigate  = useNavigate()
  const location  = useLocation()
  const requested  = new URLSearchParams(location.search).get('redirect') || null
  const redirectTo = /^\/(?![\/\\])[^\\\t\n]*$/.test(requested || '') ? requested : null

  // If already logged in, go to dashboard
  useEffect(() => {
    if (user) navigate(redirectTo || getDashboardPath(user.role), { replace: true })
  }, [user, navigate, getDashboardPath])

  // Detect offline state
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener('online',  update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) { toast.error('Enter your email and password.'); return }
    setBusy(true)
    const result = await login(email, password)
    setBusy(false)

    if (result.success) {
      toast.success(`Welcome, ${result.user.name?.split(' ')[0]}`)
      navigate(redirectTo || getDashboardPath(result.user.role), { replace: true })
    } else {
      toast.error(result.error || 'Login failed.')
    }
  }

  return (
    <AuthShell title="Sign in" subtitle="Access your appointments and pet records.">
          {offline && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5 rounded-xl px-4 py-3 mb-5 text-sm"
              style={{ background: 'rgba(255,200,0,0.07)', border: '1px solid rgba(255,200,0,0.2)' }}>
              <WifiOff size={14} style={{ color: '#e8c870', flexShrink: 0 }} />
              <span style={{ color: '#e8c870' }}>
                You're offline. Reconnect to sign in.
              </span>
            </motion.div>
          )}

          <h1 className="font-display text-3xl mb-1.5" style={{ color: 'var(--text-primary)' }}>Welcome back</h1>
          <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
            Sign in with your Mingalar account credentials
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold mb-1.5 tracking-wide"
                style={{ color: 'var(--text-muted)' }}>Email Address</label>
              <input className="form-input" type="email" placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)}
                required autoComplete="email" autoFocus disabled={busy} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold tracking-wide" style={{ color: 'var(--text-muted)' }}>Password</label>
                <button type="button" className="text-xs hover:underline transition-opacity"
                  style={{ color: 'var(--gold)' }}
                  onClick={() => navigate('/forgot-password')}>
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input className="form-input pr-10"
                  type={showPw ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                  required autoComplete="current-password" disabled={busy} />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 transition-opacity"
                  style={{ color: 'var(--text-faint)' }}
                  tabIndex={-1} onClick={() => setShowPw(v => !v)}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={busy}
              className="btn-primary w-full justify-center py-3.5 mt-1 text-sm font-semibold transition-all"
              style={{ opacity: busy ? 0.8 : 1, cursor: busy ? 'wait' : 'pointer' }}>
              {busy
                ? <><span className="inline-block w-4 h-4 border-2 border-[#0B1628]/30 border-t-[#0B1628] rounded-full animate-spin mr-2" />Signing in…</>
                : 'Sign In →'
              }
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1" style={{ background: 'var(--border-subtle)' }} />
            <span className="text-xs" style={{ color: 'var(--text-faint)' }}>New to Mingalar?</span>
            <div className="h-px flex-1" style={{ background: 'var(--border-subtle)' }} />
          </div>

          <p className="text-center text-sm" style={{ color: 'var(--text-faint)' }}>
            Register as a pet owner →{' '}
            <Link to="/register" className="font-semibold hover:underline" style={{ color: '#C9A84C' }}>
              Create account
            </Link>
          </p>
          <p className="text-center text-xs mt-3" style={{ color: 'var(--text-faint)' }}>
            Are you a vet or staff?{' '}
            <a href="mailto:admin@mingalarpetclinic.com" className="hover:underline"
              style={{ color: 'var(--text-muted)' }}>Contact admin</a>
          </p>
    </AuthShell>
  )
}
