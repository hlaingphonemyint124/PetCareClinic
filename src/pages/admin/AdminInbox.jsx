import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'
import { uploadPhoto } from '../../lib/uploadPhoto'

function useRows(query) {
  const [rows, setRows] = useState([])
  const load = useCallback(async () => {
    const { data, error } = await query()
    if (error) toast.error(error.message)
    setRows(data || [])
  }, [query])
  useEffect(() => { load() }, [load])
  useLive(load)
  return [rows, load]
}
const messages = () => supabase.from('contact_messages').select('*').order('created_at', { ascending: false })
const doctors = () => supabase.from('users').select('*').eq('role', 'vet').order('name')
const check = ({ data, error }, ok) => error || !data?.length ? toast.error(error?.message || 'Nothing was changed.') : (toast.success(ok), true)

export function AdminMessages() {
  const [rows, load] = useRows(messages)
  const run = async (q, ok) => { if (check(await q.select('id'), ok)) load() }
  const table = () => supabase.from('contact_messages')
  return (
    <AdminLayout title="Messages" subtitle={`${rows.filter(m => !m.is_read).length} unread`}>
      {!rows.length && <p className="card">No messages yet.</p>}
      <div className="space-y-3">
        {rows.map(m => (
          <article key={m.id} className="card fade-up" style={{ borderLeft: m.is_read ? undefined : '3px solid var(--gold)' }}>
            <h2 className="font-semibold">{m.subject} · {m.name}</h2>
            <p className="text-xs mb-2 opacity-60">{m.email} · {new Date(m.created_at).toLocaleString('en-GB')}</p>
            <p className="text-sm whitespace-pre-wrap break-words mb-3">{m.message}</p>
            <div className="flex flex-wrap gap-2">
              <a className="btn-primary" href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`}>Reply</a>
              <button className="btn-ghost" onClick={() => run(table().update({ is_read: !m.is_read }).eq('id', m.id), 'Updated')}>Mark {m.is_read ? 'unread' : 'read'}</button>
              <button className="btn-danger" onClick={() => window.confirm('Delete this message?') && run(table().delete().eq('id', m.id), 'Deleted')}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  )
}

const FIELDS = [['specialty', 'Specialty'], ['education', 'Education'], ['experience', 'Experience, e.g. 8 years'], ['work_days', 'Working days, e.g. Mon Tue Fri']]

function DoctorCard({ doctor, onSaved }) {
  const [form, setForm] = useState(doctor)
  const [busy, setBusy] = useState(false)
  const photo = async e => {
    if (!e.target.files[0]) return
    setBusy(true)
    try { const avatar_url = await uploadPhoto(e.target.files[0]); setForm(f => ({ ...f, avatar_url })) }
    catch (err) { toast.error(err.message) }
    setBusy(false)
  }
  const save = async e => {
    e.preventDefault()
    const patch = Object.fromEntries(['avatar_url', ...FIELDS.map(f => f[0])].map(k => [k, form[k] || null]))
    if (check(await supabase.from('users').update(patch).eq('id', doctor.id).select('id'), 'Profile saved')) onSaved()
  }
  return (
    <form onSubmit={save} className="card space-y-2 fade-up">
      <img src={form.avatar_url || '/cover-fallback.svg'} alt="" className="w-full aspect-[4/3] object-cover object-top rounded-lg" />
      <h2 className="font-semibold">{doctor.name}</h2>
      <input type="file" accept="image/*,.heic,.heif" className="form-input" aria-label="Photo" onChange={photo} />
      {FIELDS.map(([k, label]) => <input key={k} className="form-input" placeholder={label} aria-label={label} value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} />)}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Uploading…' : 'Save profile'}</button>
    </form>
  )
}

export function AdminDoctors() {
  const [rows, load] = useRows(doctors)
  return (
    <AdminLayout title="Doctor profiles" subtitle="Shown on the website and booking page">
      {!rows.length && <p className="card">Give a user the veterinarian role to see them here.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map(d => <DoctorCard key={d.id} doctor={d} onSaved={load} />)}</div>
    </AdminLayout>
  )
}
