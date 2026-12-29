import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import AuthShell from '../../components/layout/AuthShell'
import { supabase } from '../../lib/supabase'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState('')
  const send = async e => {
    e.preventDefault()
    setState('busy')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` })
    setState(error ? '' : 'sent')
    if (error) toast.error(error.message)
  }
  return (
    <AuthShell title="Reset your password" subtitle="We will email you a secure link.">
      {state === 'sent' ? <p role="status" className="text-sm mb-4">If an account uses that email, a reset link is on its way. Check your spam folder too.</p> : (
        <form onSubmit={send} className="space-y-4">
          <input className="form-input" type="email" required autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <button className="btn-primary w-full" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <Link to="/login" className="block text-center text-sm underline mt-4">Back to sign in</Link>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [pass, setPass] = useState({ next: '', again: '' })
  const [busy, setBusy] = useState(false)
  const save = async e => {
    e.preventDefault()
    if (pass.next !== pass.again) return toast.error('The passwords do not match.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pass.next })
    setBusy(false)
    if (error) return toast.error(/session/i.test(error.message) ? 'This link has expired. Request a new one.' : error.message)
    await supabase.auth.signOut()
    toast.success('Password changed. Please sign in.')
    navigate('/login')
  }
  return (
    <AuthShell title="Choose a new password" subtitle="At least 8 characters.">
      <form onSubmit={save} className="space-y-4">
        {[['next', 'New password'], ['again', 'Repeat new password']].map(([k, label]) => (
          <input key={k} className="form-input" type="password" required minLength={8} autoComplete="new-password" aria-label={label} placeholder={label} value={pass[k]} onChange={e => setPass({ ...pass, [k]: e.target.value })} />
        ))}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
      <Link to="/forgot-password" className="block text-center text-sm underline mt-4">Request a new link</Link>
    </AuthShell>
  )
}
