import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import Crud from '../admin/Crud'
import { money, total } from '../admin/AdminRecords'
import { DashLayout } from '../_shared/DashLayout'
import CountUp from '../../components/shared/CountUp'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'
import { useVets } from '../../lib/useVets'
import { useServices } from '../../lib/useServices'

const F = (key, label, extra = {}) => ({ key, label, ...extra })
const day = (d = new Date()) => new Date(new Date(d).getTime() + 6.5 * 3600e3).toISOString().slice(0, 10)
const time = d => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Yangon' })
const person = role => ({ table: 'users', label: 'name', match: 'email', only: u => u.role === role })
const OPEN = ['pending', 'confirmed', 'in_progress']

// Today's appointments, kept live
function useToday() {
  const [rows, setRows] = useState(null)
  const load = useCallback(async () => {
    const start = new Date(`${day()}T00:00:00+06:30`)
    const { data, error } = await supabase.from('appointments').select('*, pets(pet_name, users(name, phone))')
      .gte('appointment_date', start.toISOString()).lt('appointment_date', new Date(+start + 864e5).toISOString()).order('appointment_date')
    if (error) toast.error(/checked_in_at/.test(error.message) ? 'Run RECEPTION.sql in Supabase.' : error.message)
    setRows(data || [])
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  const update = async (id, values, message) => {
    const { data, error } = await supabase.from('appointments').update(values).eq('id', id).select('id')
    if (error || !data?.length) toast.error(error?.message || 'Not updated.', { id: 'appt' })
    else toast.success(message, { id: 'appt' })
    load()
  }
  return { rows, update }
}

function Visit({ a, vets, update }) {
  const step = a.status === 'in_progress' ? ['Complete', { status: 'completed' }]
    : !a.checked_in_at ? ['Check in', { checked_in_at: new Date().toISOString(), status: 'confirmed' }]
    : ['Start visit', { status: 'in_progress' }]
  return (
    <div className="flex flex-wrap items-center gap-2 py-3 border-t border-white/5 fade-up">
      <b className="text-sm w-12" style={{ color: 'var(--gold)' }}>{time(a.appointment_date)}</b>
      <span className="flex-1 min-w-[150px]">
        <span className="block text-sm font-semibold">{a.pets?.pet_name || 'Pet'} · {a.pets?.users?.name || 'Owner'}</span>
        <span className="block text-xs opacity-60">{a.service_name} · {a.status.replace('_', ' ')}{a.pets?.users?.phone && ` · ${a.pets.users.phone}`}</span>
      </span>
      {OPEN.includes(a.status) && <>
        <select className="form-select !w-44" aria-label="Assign veterinarian" value={a.vet_id || ''}
          onChange={e => update(a.id, { vet_id: e.target.value || null }, 'Veterinarian assigned')}>
          <option value="">Assign vet…</option>
          {vets.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <button className="btn-primary !px-3" onClick={() => update(a.id, step[1], `${step[0]}: done`)}>{step[0]}</button>
        <button className="btn-danger !px-3" onClick={() => window.confirm('Cancel this visit?') && update(a.id, { status: 'cancelled' }, 'Visit cancelled')}>Cancel</button>
      </>}
    </div>
  )
}

function Board({ title, sections }) {
  const { rows, update } = useToday()
  const { vets } = useVets()
  const [q, setQ] = useState('')
  const all = rows || []
  const match = a => `${a.pets?.pet_name} ${a.pets?.users?.name} ${a.pets?.users?.phone}`.toLowerCase().includes(q.trim().toLowerCase())
  const stats = [
    ['Today', all.filter(a => a.status !== 'cancelled').length],
    ['Waiting', all.filter(a => a.checked_in_at && a.status === 'confirmed').length],
    ['In visit', all.filter(a => a.status === 'in_progress').length],
    ['Completed', all.filter(a => a.status === 'completed').length],
  ]
  return (
    <DashLayout title={title} subtitle="Live, updates automatically">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card lift"><span className="block font-display text-3xl" style={{ color: 'var(--gold)' }}><CountUp value={value} /></span><span className="text-xs opacity-70">{label}</span></div>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input type="search" className="form-input sm:flex-1" placeholder="Search pet, owner or phone" aria-label="Search" value={q} onChange={e => setQ(e.target.value)} />
        <Link to="/dashboard/reception/walkins" className="btn-primary whitespace-nowrap">+ Walk-in</Link>
      </div>
      <div className="space-y-4">
        {sections.map(([name, test, empty]) => {
          const list = all.filter(a => test(a) && match(a))
          return (
            <section key={name} className="card">
              <h2 className="font-semibold mb-2">{name} ({list.length})</h2>
              {!rows ? <div className="h-16 animate-pulse rounded-lg bg-white/5" /> : !list.length && <p className="text-sm opacity-60">{empty}</p>}
              {list.map(a => <Visit key={a.id} a={a} vets={vets} update={update} />)}
            </section>
          )
        })}
      </div>
    </DashLayout>
  )
}

export const ReceptionDashboard = () => <Board key="d" title="Reception dashboard" sections={[
  ['Arriving today', a => !a.checked_in_at && ['pending', 'confirmed'].includes(a.status), 'Nobody else is expected.'],
  ['Checked in and in visit', a => (a.checked_in_at && a.status === 'confirmed') || a.status === 'in_progress', 'No one is waiting.'],
  ['Finished', a => ['completed', 'cancelled', 'no_show'].includes(a.status), 'Nothing finished yet.'],
]} />

export const ReceptionQueue = () => <Board key="q" title="Live queue" sections={[
  ['In visit', a => a.status === 'in_progress', 'No visit in progress.'],
  ['Waiting', a => a.checked_in_at && a.status === 'confirmed', 'The queue is empty.'],
]} />

export const ReceptionAppointments = () => <Crud key="a" Layout={DashLayout} title="Appointments" noun="appointment" table="appointments" filter="status" order="appointment_date" fields={[
  F('appointment_date', 'Date and time', { list: true, required: true, type: 'datetime' }),
  F('pet_id', 'Pet', { list: true, required: true, ref: { table: 'pets', label: 'pet_name' } }),
  F('vet_id', 'Veterinarian', { list: true, ref: person('vet') }),
  F('service_name', 'Service', { list: true, required: true }),
  F('status', 'Status', { list: true, required: true, options: [...OPEN, 'completed', 'cancelled', 'no_show'], start: 'confirmed' }),
  F('duration_minutes', 'Minutes', { type: 'number', fallback: 30, start: 30 }), F('notes', 'Notes'),
]} />

export const ReceptionCustomers = () => <Crud key="c" Layout={DashLayout} title="Customers" noun="customer" table="users" where={{ role: 'owner' }}
  prepare={v => ({ ...v, email: v.email || `${crypto.randomUUID()}@profile.invalid` })} fields={[
    F('name', 'Name', { list: true, required: true }), F('phone', 'Phone', { list: true }),
    F('email', 'Email (record only)', { list: true, type: 'email' }),
  ]} />

export const ReceptionInvoices = () => <Crud key="i" Layout={DashLayout} title="Invoices" noun="invoice" table="payments" filter="status" csv="invoice_number" prepare={total} fields={money} />

const EMPTY = { owner: '', name: '', phone: '', pet: '', petName: '', species: 'Dog', service: '', vet: '' }

export function ReceptionWalkins() {
  const { vets } = useVets()
  const { services } = useServices()
  const [people, setPeople] = useState([])
  const [pets, setPets] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    const [u, p] = await Promise.all([
      supabase.from('users').select('id,name,phone').eq('role', 'owner').order('name'),
      supabase.from('pets').select('id,pet_name,owner_id').order('pet_name'),
    ])
    setPeople(u.data || [])
    setPets(p.data || [])
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  const set = patch => setForm(f => ({ ...f, ...patch }))
  const theirs = pets.filter(p => p.owner_id === form.owner)

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      const add = async (table, row) => {
        const { data, error } = await supabase.from(table).insert(row).select('id').single()
        if (error) throw error
        return data.id
      }
      let owner = form.owner
      if (!owner) {
        const id = crypto.randomUUID()
        owner = await add('users', { id, role: 'owner', name: form.name.trim(), phone: form.phone.trim(), email: `${id}@profile.invalid` })
        set({ owner }) // a retry reuses this customer
      }
      let pet = form.pet
      if (!pet) {
        pet = await add('pets', { owner_id: owner, pet_name: form.petName.trim(), species: form.species })
        set({ pet: String(pet) })
      }
      const service = services.find(s => String(s.id) === form.service)
      const now = new Date().toISOString()
      await add('appointments', { pet_id: Number(pet), vet_id: form.vet || null, service_id: service.id, service_name: service.name,
        duration_minutes: parseInt(service.duration) || 30, appointment_date: now, checked_in_at: now, status: 'confirmed' })
      toast.success('Added to the queue')
      setForm(EMPTY)
    } catch (err) { toast.error(err.message) }
    setBusy(false)
  }
  const select = (label, key, options, blank, required) => (
    <label className="block text-xs">{label}
      <select className="form-select mt-1" required={required} value={form[key]} onChange={e => set({ [key]: e.target.value, ...(key === 'owner' && { pet: '' }) })}>
        <option value="">{blank}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
  const input = (label, key) => (
    <label className="block text-xs">{label} *<input className="form-input mt-1" required value={form[key]} onChange={e => set({ [key]: e.target.value })} /></label>
  )
  return (
    <DashLayout title="Walk-ins" subtitle="Register and check in a visitor">
      <form onSubmit={submit} className="max-w-2xl mx-auto space-y-4">
        <section className="card grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">{select('Customer', 'owner', people.map(p => [p.id, `${p.name}${p.phone ? ` · ${p.phone}` : ''}`]), 'New customer')}</div>
          {!form.owner && <>{input('Name', 'name')}{input('Phone', 'phone')}</>}
          <div className="sm:col-span-2">{select('Pet', 'pet', theirs.map(p => [String(p.id), p.pet_name]), 'New pet')}</div>
          {!form.pet && <>{input('Pet name', 'petName')}{select('Species', 'species', ['Dog', 'Cat', 'Rabbit', 'Bird', 'Reptile', 'Hamster', 'Other'].map(s => [s, s]), 'Choose…', true)}</>}
        </section>
        <section className="card grid sm:grid-cols-2 gap-3">
          {select('Service *', 'service', services.map(s => [String(s.id), `${s.name} · ฿${s.price.toLocaleString()}`]), 'Choose…', true)}
          {select('Veterinarian', 'vet', vets.map(v => [v.id, v.name]), 'Assign later')}
        </section>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Adding…' : 'Add to queue'}</button>
      </form>
    </DashLayout>
  )
}
