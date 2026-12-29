import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DashLayout } from './_shared/DashLayout'
import { useApp } from '../lib/AppContext'
import { useLive } from '../lib/live'
import { useVets } from '../lib/useVets'
import { supabase } from '../lib/supabase'

const date = (d, time) => d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', ...(time && { timeStyle: 'short' }), timeZone: 'Asia/Yangon' }) : '—'

// Rows for the signed-in owner, refreshed when the database changes
function useMine(table, select, column, order) {
  const { user } = useApp()
  const [rows, setRows] = useState(null)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select(select).eq(column, user.id).order(order, { ascending: false })
    if (error) toast.error(error.message, { id: table })
    setRows(data || [])
  }, [table, select, column, order, user.id])
  useEffect(() => { load() }, [load])
  useLive(load)
  return [rows, load]
}
const usePets = () => useMine('pets', '*', 'owner_id', 'created_at')
const useVisits = () => useMine('appointments', '*, pets!inner(pet_name, owner_id)', 'pets.owner_id', 'appointment_date')
const upcoming = a => ['pending', 'confirmed', 'in_progress'].includes(a.status) && new Date(a.appointment_date) > Date.now() - 864e5

function Cards({ rows, empty, render }) {
  if (!rows) return <div className="card h-24 animate-pulse" />
  if (!rows.length) return <p className="card text-center">{empty}</p>
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map((r, i) => <article key={r.id} className="card lift fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>{render(r)}</article>)}</div>
}
const Line = ({ label, children }) => children ? <p className="text-sm"><span className="opacity-60">{label}: </span>{children}</p> : null

function Visits({ rows, reload }) {
  const { vets } = useVets()
  const cancel = async a => {
    if (!window.confirm('Cancel this appointment?')) return
    const { data, error } = await supabase.from('appointments').update({ status: 'cancelled' }).eq('id', a.id).select('id')
    if (error || !data?.length) return toast.error(error?.message || 'Not cancelled.')
    toast.success('Appointment cancelled')
    reload()
  }
  return <Cards rows={rows} empty="No appointments here." render={a => <>
    <p className="text-xs capitalize" style={{ color: 'var(--gold)' }}>{a.status.replace('_', ' ')}</p>
    <h3 className="font-semibold">{a.pets?.pet_name} · {a.service_name}</h3>
    <p className="text-sm">{date(a.appointment_date, true)}</p>
    <Line label="Doctor">{vets.find(v => v.id === a.vet_id)?.name}</Line>
    {['pending', 'confirmed'].includes(a.status) && upcoming(a) && <button className="btn-danger mt-3" onClick={() => cancel(a)}>Cancel visit</button>}
  </>} />
}

export function OwnerDashboard() {
  const { user } = useApp()
  const [pets] = usePets()
  const [visits, reload] = useVisits()
  const next = visits?.filter(upcoming).reverse()
  return (
    <DashLayout title="My dashboard">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="font-display text-2xl sm:text-3xl mr-auto">Hello, {user.name?.split(' ')[0]}</h2>
        <Link to="/booking" className="btn-primary">+ Book appointment</Link>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[['My pets', pets?.length, 'pets'], ['Upcoming', next?.length, 'appointments'], ['Completed', visits?.filter(v => v.status === 'completed').length, 'records']].map(([label, n, to]) => (
          <Link key={label} to={`/dashboard/owner/${to}`} className="card lift"><span className="block font-display text-3xl" style={{ color: 'var(--gold)' }}>{n ?? '…'}</span><span className="text-xs">{label}</span></Link>
        ))}
      </div>
      <h2 className="font-semibold mb-3">Next visits</h2>
      <Visits rows={next?.slice(0, 3)} reload={reload} />
    </DashLayout>
  )
}

export function OwnerAppointments() {
  const [visits, reload] = useVisits()
  const [past, setPast] = useState(false)
  return (
    <DashLayout title="Appointments">
      <div className="flex flex-wrap gap-2 mb-4">
        <button className={past ? 'btn-ghost' : 'btn-primary'} onClick={() => setPast(false)}>Upcoming</button>
        <button className={past ? 'btn-primary' : 'btn-ghost'} onClick={() => setPast(true)}>History</button>
        <Link to="/booking" className="btn-primary ml-auto">+ Book new</Link>
      </div>
      <Visits rows={visits?.filter(a => upcoming(a) !== past)} reload={reload} />
    </DashLayout>
  )
}

const PET = [['pet_name', 'Name'], ['species', 'Species', ['Dog', 'Cat', 'Rabbit', 'Bird', 'Reptile', 'Hamster', 'Other']], ['breed', 'Breed'], ['gender', 'Gender', ['Male', 'Female', 'Unknown']], ['birth_date', 'Birth date', 'date'], ['weight', 'Weight (kg)', 'number'], ['allergies', 'Allergies']]

export function OwnerPets() {
  const { user } = useApp()
  const [pets, reload] = usePets()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const done = ({ data, error }, ok) => {
    if (error || !data?.length) return toast.error(error?.message || 'Nothing was changed.')
    toast.success(ok); setForm(null); reload()
  }
  const save = async e => {
    e.preventDefault()
    setBusy(true)
    const values = { owner_id: user.id, ...Object.fromEntries(PET.map(([k]) => [k, form[k] === '' ? null : form[k] ?? null])) }
    done(await (form.id ? supabase.from('pets').update(values).eq('id', form.id) : supabase.from('pets').insert(values)).select('id'), 'Pet saved')
    setBusy(false)
  }
  const remove = async p => window.confirm(`Delete ${p.pet_name}? Their appointments and medical history are deleted too.`)
    && done(await supabase.from('pets').delete().eq('id', p.id).select('id'), 'Pet deleted')
  return (
    <DashLayout title="My pets">
      <button className="btn-primary mb-4" onClick={() => setForm({ species: 'Dog' })}>+ Add pet</button>
      <Cards rows={pets} empty="Add your first pet to book a visit." render={p => <>
        <h3 className="font-display text-xl">{p.pet_name}</h3>
        <p className="text-sm mb-2" style={{ color: 'var(--gold)' }}>{[p.species, p.breed, p.gender].filter(Boolean).join(' · ')}</p>
        <Line label="Born">{p.birth_date && date(p.birth_date)}</Line><Line label="Weight">{p.weight && `${p.weight} kg`}</Line><Line label="Allergies">{p.allergies}</Line>
        <div className="flex gap-2 mt-3"><button className="btn-ghost" onClick={() => setForm(p)}>Edit</button><button className="btn-danger" onClick={() => remove(p)}>Delete</button></div>
      </>} />
      {form && (
        <div className="modal-backdrop">
          <form onSubmit={save} role="dialog" aria-modal="true" className="modal-box p-5 space-y-3">
            <h2 className="font-display text-2xl">{form.id ? 'Edit pet' : 'Add pet'}</h2>
            {PET.map(([k, label, type]) => {
              const props = { value: form[k] ?? '', required: k === 'pet_name', onChange: e => setForm({ ...form, [k]: e.target.value }) }
              return <label key={k} className="block text-xs">{label}{Array.isArray(type)
                ? <select className="form-select mt-1" {...props}><option value="">Choose…</option>{type.map(o => <option key={o}>{o}</option>)}</select>
                : <input className="form-input mt-1" type={type || 'text'} step="0.1" min="0" {...props} />}</label>
            })}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={busy}>Save</button></div>
          </form>
        </div>
      )}
    </DashLayout>
  )
}

const child = '*, pets!inner(pet_name, owner_id)'
export function OwnerRecords() {
  const [tab, setTab] = useState('medical_records')
  const TABS = [['medical_records', 'Visits'], ['prescriptions', 'Prescriptions'], ['lab_results', 'Lab results']]
  return (
    <DashLayout title="Medical records">
      <div className="flex gap-2 overflow-x-auto mb-4">{TABS.map(([k, l]) => <button key={k} className={`${tab === k ? 'btn-primary' : 'btn-ghost'} whitespace-nowrap`} onClick={() => setTab(k)}>{l}</button>)}</div>
      <Records key={tab} table={tab} />
    </DashLayout>
  )
}
function Records({ table }) {
  const [rows] = useMine(table, child, 'pets.owner_id', 'created_at')
  return <Cards rows={rows} empty="Nothing recorded yet." render={r => <>
    <h3 className="font-semibold">{r.pets?.pet_name} · {r.diagnosis || r.test_type || r.rx_number || 'Record'}</h3>
    <p className="text-xs opacity-60 mb-2">{date(r.visit_date || r.test_date || r.created_at)}</p>
    <Line label="Treatment">{r.treatment}</Line><Line label="Follow-up">{r.follow_up_date && date(r.follow_up_date)}</Line>
    <Line label="Medicines">{Array.isArray(r.medications) && r.medications.map(m => typeof m === 'string' ? m : [m.name, m.dosage, m.frequency].filter(Boolean).join(' ')).join('; ')}</Line>
    <Line label="Instructions">{r.instructions}</Line><Line label="Result">{table === 'lab_results' && r.status}</Line><Line label="Notes">{r.interpretation || r.notes}</Line>
  </>} />
}

export function OwnerVaccines() {
  const [rows] = useMine('vaccinations', child, 'pets.owner_id', 'administered_date')
  return (
    <DashLayout title="Vaccinations">
      <Cards rows={rows} empty="No vaccinations recorded yet." render={v => {
        const late = v.next_due_date && new Date(v.next_due_date) < Date.now()
        return <>
          <h3 className="font-semibold">{v.pets?.pet_name} · {v.vaccine_name}</h3>
          <Line label="Given">{date(v.administered_date)}</Line>
          <p className="text-sm" style={{ color: late ? '#e0456a' : 'var(--gold)' }}>{v.next_due_date ? `${late ? 'Overdue since' : 'Next due'} ${date(v.next_due_date)}` : 'No next date'}</p>
          <Line label="Certificate">{v.certificate_id}</Line>
        </>
      }} />
    </DashLayout>
  )
}

export function OwnerBilling() {
  const [rows] = useMine('payments', '*', 'user_id', 'created_at')
  const due = rows?.filter(p => ['pending', 'partial'].includes(p.status)).reduce((s, p) => s + Number(p.total_amount), 0)
  return (
    <DashLayout title="Billing">
      <div className="card mb-4"><p className="text-xs opacity-60">Unpaid and part-paid invoices</p><p className="font-display text-3xl" style={{ color: 'var(--gold)' }}>฿{(due || 0).toLocaleString()}</p></div>
      <Cards rows={rows} empty="No invoices yet." render={p => <>
        <p className="text-xs capitalize" style={{ color: 'var(--gold)' }}>{p.status}</p>
        <h3 className="font-semibold">{p.invoice_number || `Payment ${p.id}`}</h3>
        <p className="font-display text-2xl">฿{Number(p.total_amount).toLocaleString()}</p>
        <p className="text-xs opacity-60">{date(p.created_at)}{p.payment_method && ` · ${p.payment_method}`}</p>
      </>} />
    </DashLayout>
  )
}
