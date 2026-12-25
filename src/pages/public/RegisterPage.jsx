import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { useApp } from '../../lib/AppContext'
import toast from 'react-hot-toast'
import AuthShell from '../../components/layout/AuthShell'

const requirements = [
  { test: (p) => p.length >= 8,             label: 'At least 8 characters' },
  { test: (p) => /[A-Z]/.test(p),           label: 'One uppercase letter' },
  { test: (p) => /[0-9]/.test(p),           label: 'One number' },
  { test: (p) => /[^A-Za-z0-9]/.test(p),   label: 'One special character' },
]

export function RegisterPage() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'', confirm:'' })
  const [showPw, setShowPw]     = useState(false)
  const [showCf, setShowCf]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const { register } = useApp()
  const navigate = useNavigate()

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const pwMet = requirements.map(r => r.test(form.password))
  const allMet = pwMet.every(Boolean)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim())  { toast.error('Please enter your full name.'); return }
    if (!allMet)            { toast.error('Password does not meet requirements.'); return }
    if (form.password !== form.confirm) { toast.error('Passwords do not match.'); return }
    setLoading(true)
    const result = await register(form.name.trim(), form.email, form.password, form.phone)
    setLoading(false)
    if (result.success) {
      if (result.message) {
        toast.success(result.message)
        navigate('/login')
      } else {
        toast.success(`Welcome to Mingalar, ${form.name.split(' ')[0]}! 🐾`)
        navigate('/dashboard/owner')
      }
    } else {
      toast.error(result.error)
    }
  }

  return (
    <AuthShell title="Create account" subtitle="Register as a pet owner to book visits.">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5 tracking-wide" style={{ color:'var(--text-muted)' }}>Full Name *</label>
            <input className="form-input" placeholder="Ko Kyaw Zin" value={form.name}
              onChange={set('name')} required autoComplete="name" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 tracking-wide" style={{ color:'var(--text-muted)' }}>Email Address *</label>
            <input className="form-input" type="email" placeholder="you@example.com" value={form.email}
              onChange={set('email')} required autoComplete="email" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 tracking-wide" style={{ color:'var(--text-muted)' }}>Phone (Myanmar)</label>
            <input className="form-input" placeholder="09-xxx-xxxxxx" value={form.phone}
              onChange={set('phone')} autoComplete="tel" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 tracking-wide" style={{ color:'var(--text-muted)' }}>Password *</label>
            <div className="relative">
              <input className="form-input pr-10" type={showPw ? 'text' : 'password'} placeholder="Create a strong password"
                value={form.password} onChange={set('password')} required autoComplete="new-password" />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color:'var(--text-faint)' }} onClick={() => setShowPw(p => !p)}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
            {form.password.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {requirements.map((r, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <CheckCircle2 size={11} style={{ color: pwMet[i] ? 'var(--gold)' : 'var(--text-faint)', flexShrink:0 }} />
                    <span className="text-[10px]" style={{ color: pwMet[i] ? 'var(--text-muted)' : 'var(--text-faint)' }}>{r.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 tracking-wide" style={{ color:'var(--text-muted)' }}>Confirm Password *</label>
            <div className="relative">
              <input className="form-input pr-10"
                type={showCf ? 'text' : 'password'} placeholder="Repeat your password"
                value={form.confirm} onChange={set('confirm')} required autoComplete="new-password"
                style={{ borderColor: form.confirm && form.confirm !== form.password ? 'rgba(255,77,77,0.5)' : undefined }} />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color:'var(--text-faint)' }} onClick={() => setShowCf(p => !p)}>
                {showCf ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
            {form.confirm && form.confirm !== form.password && (
              <p className="text-[11px] mt-1.5" style={{ color:'#ff6b6b' }}>Passwords do not match</p>
            )}
          </div>

          <button type="submit" className="btn-primary w-full justify-center py-3.5 mt-2"
            disabled={loading || !allMet || form.password !== form.confirm}>
            {loading
              ? <><span className="animate-spin mr-2">⏳</span>Creating account…</>
              : 'Create Account →'
            }
          </button>
        </form>

        <p className="text-xs text-center mt-4" style={{ color:'var(--text-faint)' }}>
          By creating an account you agree to our{' '}
          <span className="hover:underline cursor-pointer" style={{ color:'var(--gold)' }}>Privacy Policy</span>
        </p>

        <p className="text-center text-sm mt-6" style={{ color:'var(--text-faint)' }}>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold hover:underline" style={{ color:'#C9A84C' }}>Sign in</Link>
        </p>
    </AuthShell>
  )
}
