import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'
import { uploadPhoto } from '../../lib/uploadPhoto'
import { DAYS, availability } from '../../lib/availability'
import DoctorPhoto from '../../components/public/DoctorPhoto'

const FIELDS = [['specialty', 'Specialty'], ['education', 'Education'], ['experience', 'Experience, e.g. 8 years']]
const FILTERS = {
  all: ['All', () => true],
  today: ['Available today', d => availability(d).today && d.show_on_site !== false],
  off: ['Not taking bookings', d => d.is_available === false],
  hidden: ['Hidden', d => d.show_on_site === false],
}
const NEW = { name: '', specialty: '', education: '', experience: '', work_days: 'Mon Tue Wed Thu Fri', avatar_url: '', is_available: true, show_on_site: true }

export function AdminDoctors() {
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('users').select('*').eq('role', 'vet').order('name')
    if (error) toast.error(error.message)
    setRows(data || [])
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  useEffect(() => {
    const esc = e => e.key === 'Escape' && setForm(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  const done = ({ data, error }, ok) => {
    if (error || !data?.length) {
      toast.error(/column/.test(error?.message || '') ? 'Run DOCTORS.sql in Supabase first.' : error?.message || 'Nothing was changed.')
      return false
    }
    toast.success(ok)
    load()
    return true
  }
  const patch = async (id, values, ok) => done(await supabase.from('users').update(values).eq('id', id).select('id'), ok)
  const remove = async d => {
    if (!window.confirm(`Delete ${d.name}? Their appointments will have no doctor, and a login account would lose access. To keep records, choose Hide instead.`)) return
    done(await supabase.from('users').delete().eq('id', d.id).select('id'), 'Doctor deleted')
  }
  const photo = async e => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy('Uploading…')
    try { const avatar_url = await uploadPhoto(file); setForm(f => f && { ...f, avatar_url }) }
    catch (err) { toast.error(err.message || 'This photo could not be read.') }
    setBusy('')
  }
  const save = async e => {
    e.preventDefault()
    setBusy('Saving…')
    const values = Object.fromEntries(Object.keys(NEW).map(k => [k, typeof form[k] === 'string' ? form[k].trim() || null : form[k] ?? NEW[k]]))
    let ok
    if (form.id) ok = await patch(form.id, values, 'Profile saved')
    else {
      // A website profile only: the placeholder email never clashes with a real sign-up
      const id = crypto.randomUUID()
      ok = done(await supabase.from('users').insert({ ...values, id, role: 'vet', email: `${id}@profile.invalid` }).select('id'), 'Doctor added')
    }
    setBusy('')
    if (ok) setForm(null)
  }
  const toggleDay = day => setForm(f => {
    const days = (f.work_days || '').split(' ').filter(Boolean)
    const next = days.includes(day) ? days.filter(d => d !== day) : [...days, day]
    return { ...f, work_days: DAYS.filter(d => next.includes(d)).join(' ') }
  })

  const all = rows || []
  const shown = all.filter(d => FILTERS[filter][1](d) && `${d.name} ${d.specialty || ''}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <AdminLayout title="Doctor profiles" subtitle="Shown on the homepage, Doctors page and booking">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {Object.entries(FILTERS).map(([key, [label, test]]) => (
          <button key={key} onClick={() => setFilter(key)} aria-pressed={filter === key} className="card lift text-left"
            style={{ outline: filter === key ? '2px solid var(--gold)' : 'none', outlineOffset: -2 }}>
            <span className="block font-display text-3xl" style={{ color: 'var(--gold)' }}>{all.filter(test).length}</span>
            <span className="text-xs">{key === 'all' ? 'All doctors' : label}</span>
          </button>
        ))}
      </div>
      <div className="card flex flex-col sm:flex-row gap-3 mb-4" style={{ padding: 12 }}>
        <input className="form-input sm:flex-1" type="search" placeholder="Search by name or specialty" aria-label="Search doctors" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn-primary whitespace-nowrap" onClick={() => setForm({ ...NEW })}>+ Add doctor</button>
      </div>

      {!rows && <p>Loading…</p>}
      {rows && !shown.length && <p className="card text-center">No doctors here yet.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {shown.map(d => {
          const a = availability(d)
          return (
            <article key={d.id} className="card lift fade-up flex flex-col overflow-hidden" style={{ padding: 0 }}>
              <DoctorPhoto doctor={d} className="aspect-[4/3]" />
              <div className="p-4 flex flex-col flex-1">
                <p className="text-xs font-semibold mb-1" style={{ color: a.today ? '#1f9d63' : 'var(--text-muted)' }}>● {a.label}{d.show_on_site === false && ' · Hidden'}</p>
                <h2 className="font-semibold">{d.name}</h2>
                <p className="text-sm" style={{ color: 'var(--gold)' }}>{d.specialty || 'No specialty yet'}</p>
                <p className="text-xs opacity-60 mb-3">{d.work_days || 'Working days not set'}</p>
                <label className="flex items-center gap-2 text-sm mb-3 mt-auto cursor-pointer">
                  <input type="checkbox" checked={d.is_available !== false} onChange={e => patch(d.id, { is_available: e.target.checked }, 'Availability updated')} />
                  Accepting bookings
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button className="btn-ghost !px-2" onClick={() => setForm({ ...NEW, ...d })}>Edit</button>
                  <button className="btn-ghost !px-2" onClick={() => patch(d.id, { show_on_site: d.show_on_site === false }, 'Visibility updated')}>{d.show_on_site === false ? 'Show' : 'Hide'}</button>
                  <button className="btn-danger !px-2" onClick={() => remove(d)}>Delete</button>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {form && (
        <div className="modal-backdrop">
          <form onSubmit={save} role="dialog" aria-modal="true" aria-label="Doctor profile" className="modal-box p-5 space-y-3">
            <h2 className="font-display text-2xl">{form.id ? 'Edit doctor' : 'Add doctor'}</h2>
            <div className="flex flex-col sm:flex-row gap-3 items-start">
              <DoctorPhoto doctor={form} className="aspect-square rounded-xl sm:!w-32" />
              <div className="flex-1 w-full space-y-2">
                <input type="file" accept="image/*,.heic,.heif,.tif,.tiff" className="form-input" aria-label="Upload photo" disabled={!!busy} onChange={photo} />
                {form.avatar_url && <button type="button" className="btn-danger" onClick={() => setForm({ ...form, avatar_url: '' })}>Remove photo</button>}
              </div>
            </div>
            <label className="block text-xs">Full name
              <input className="form-input mt-1" required maxLength={80} placeholder="Dr. …" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </label>
            {FIELDS.map(([k, label]) => (
              <label key={k} className="block text-xs">{label}
                <input className="form-input mt-1" maxLength={120} value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <fieldset>
              <legend className="text-xs mb-2">Working days</legend>
              <div className="flex flex-wrap gap-2">
                {DAYS.map(d => {
                  const on = (form.work_days || '').includes(d)
                  return <button type="button" key={d} aria-pressed={on} className={on ? 'btn-primary !px-3' : 'btn-ghost !px-3'} onClick={() => toggleDay(d)}>{d}</button>
                })}
              </div>
            </fieldset>
            {[['is_available', 'Accepting bookings'], ['show_on_site', 'Show on website']].map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form[k] !== false} onChange={e => setForm({ ...form, [k]: e.target.checked })} /> {label}
              </label>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn-primary" disabled={!!busy}>{busy || 'Save'}</button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  )
}
