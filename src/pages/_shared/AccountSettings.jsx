import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DashLayout } from './DashLayout'
import { useApp } from '../../lib/AppContext'
import { supabase } from '../../lib/supabase'
import { uploadPhoto } from '../../lib/uploadPhoto'

export function AccountSettings() {
  const { user, setUser, logout } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', avatar_url: user.avatar_url || '' })
  const [pass, setPass] = useState({ current: '', next: '', again: '' })
  const [busy, setBusy] = useState('')
  const photo = async e => {
    const file = e.target.files[0]
    if (!file) return
    setBusy('photo')
    try { const avatar_url = await uploadPhoto(file, `avatars/${user.id}/`); setForm(f => ({ ...f, avatar_url })) }
    catch (err) { toast.error(err.message) }
    setBusy('')
  }
  const saveProfile = async e => {
    e.preventDefault()
    setBusy('profile')
    const values = { name: form.name.trim(), phone: form.phone.trim() || null, avatar_url: form.avatar_url || null }
    const { data, error } = await supabase.from('users').update(values).eq('id', user.id).select().single()
    setBusy('')
    if (error) return toast.error(error.message)
    setUser(data)
    toast.success('Profile saved')
  }
  const savePassword = async e => {
    e.preventDefault()
    if (pass.next !== pass.again) return toast.error('The new passwords do not match.')
    setBusy('password')
    const check = await supabase.auth.signInWithPassword({ email: user.email, password: pass.current })
    const { error } = check.error ? { error: { message: 'Your current password is wrong.' } } : await supabase.auth.updateUser({ password: pass.next })
    setBusy('')
    if (error) return toast.error(error.message)
    setPass({ current: '', next: '', again: '' })
    toast.success('Password changed')
  }
  return (
    <DashLayout title="Profile and account settings">
      <div className="grid lg:grid-cols-2 gap-4 max-w-4xl mx-auto">
        <form onSubmit={saveProfile} className="card space-y-3 fade-up">
          <h2 className="font-semibold">Profile</h2>
          <img src={form.avatar_url || '/cover-fallback.svg'} alt="Profile" className="w-24 h-24 rounded-full object-cover" />
          <input type="file" accept="image/*,.heic,.heif" className="form-input" aria-label="Profile photo" onChange={photo} />
          <label className="block text-xs">Full name<input className="form-input mt-1" required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label className="block text-xs">Phone<input type="tel" className="form-input mt-1" maxLength={30} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
          <button className="btn-primary w-full" disabled={!!busy}>{busy === 'photo' ? 'Uploading…' : 'Save profile'}</button>
        </form>
        <div className="space-y-4">
          <form onSubmit={savePassword} className="card space-y-3 fade-up">
            <h2 className="font-semibold">Account</h2>
            <label className="block text-xs">Email<input className="form-input mt-1" readOnly value={user.email} /></label>
            {[['current', 'Current password', 'current-password'], ['next', 'New password (8 or more characters)', 'new-password'], ['again', 'Repeat new password', 'new-password']].map(([k, label, auto]) => (
              <label key={k} className="block text-xs">{label}<input type="password" autoComplete={auto} required minLength={k === 'current' ? 1 : 8} className="form-input mt-1" value={pass[k]} onChange={e => setPass({ ...pass, [k]: e.target.value })} /></label>
            ))}
            <button className="btn-primary w-full" disabled={!!busy}>Change password</button>
          </form>
          <button className="btn-danger w-full" onClick={async () => { await logout(); navigate('/login') }}>Sign out</button>
        </div>
      </div>
    </DashLayout>
  )
}
