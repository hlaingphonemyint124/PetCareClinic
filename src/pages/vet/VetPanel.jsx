import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import Crud from '../admin/Crud'
import { DashLayout } from '../_shared/DashLayout'
import CountUp from '../../components/shared/CountUp'
import { useApp } from '../../lib/AppContext'
import { useLive } from '../../lib/live'
import { supabase } from '../../lib/supabase'

const F = (key, label, extra = {}) => ({ key, label, ...extra })
const pet = F('pet_id', 'Pet', { list: true, required: true, ref: { table: 'pets', label: 'pet_name' } })
const time = iso => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Yangon' })
const yangonDay = (d = new Date()) => new Date(new Date(d).getTime() + 6.5 * 3600e3).toISOString().slice(0, 10)

// Every list below shows and creates only the signed-in vet's records
function Mine(props) {
  const { user } = useApp()
  return <Crud Layout={DashLayout} where={{ vet_id: user.id }} {...props} />
}

export const VetSchedule = () => <Mine key="s" title="My schedule" noun="appointment" table="appointments" filter="status" order="appointment_date" fields={[
  F('appointment_date', 'Date and time', { list: true, required: true, type: 'datetime' }), pet,
  F('service_name', 'Service', { list: true, required: true }),
  F('status', 'Status', { list: true, required: true, options: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'], start: 'confirmed' }),
  F('duration_minutes', 'Minutes', { type: 'number', fallback: 30, start: 30 }), F('room', 'Room', { list: true }), F('notes', 'Notes'),
]} />

export const VetPatients = () => <Crud key="p" Layout={DashLayout} title="Patients" noun="patient" table="pets" filter="species" fields={[
  F('pet_name', 'Name', { list: true, required: true }),
  F('owner_id', 'Owner', { list: true, required: true, ref: { table: 'users', label: 'name', match: 'email', only: u => u.role === 'owner' } }),
  F('species', 'Species', { list: true, options: ['Dog', 'Cat', 'Rabbit', 'Bird', 'Reptile', 'Hamster', 'Other'] }),
  F('breed', 'Breed', { list: true }), F('gender', 'Gender', { options: ['Male', 'Female', 'Unknown'] }),
  F('birth_date', 'Birth date', { type: 'date' }), F('weight', 'Weight (kg)', { type: 'number', list: true }),
  F('allergies', 'Allergies', { list: true }), F('notes', 'Notes'),
]} />

export const VetMedicalRecords = () => <Mine key="r" title="Medical records" noun="record" table="medical_records" order="visit_date" fields={[
  F('visit_date', 'Visit date', { list: true, required: true, type: 'date' }), pet,
  F('diagnosis', 'Diagnosis', { list: true, required: true }), F('complaint', 'Complaint'),
  F('treatment', 'Treatment', { list: true }), F('prescription', 'Prescription'),
  F('follow_up_date', 'Follow-up date', { list: true, type: 'date' }), F('fee', 'Fee (฿)', { type: 'number' }), F('notes', 'Notes'),
]} />

const medText = m => Array.isArray(m) ? m.map(x => typeof x === 'string' ? x : [x.name, x.dosage || x.dose, x.frequency, x.duration].filter(Boolean).join(' ')).join('; ') : ''
export const VetPrescriptions = () => <Mine key="x" title="Prescriptions" noun="prescription" table="prescriptions"
  prepare={v => ({ ...v, rx_number: v.rx_number || `RX-${crypto.randomUUID().slice(0, 8).toUpperCase()}` })}
  fields={[
    F('rx_number', 'Rx number', { list: true }), pet,
    F('medications', 'Medicines (separate with ;)', { list: true, required: true, read: medText, write: s => s.split(';').map(n => ({ name: n.trim() })).filter(x => x.name) }),
    F('instructions', 'Instructions', { list: true }), F('refills', 'Refills', { type: 'number', fallback: 0, start: 0 }),
    F('is_active', 'Active', { type: 'checkbox', list: true, start: true }),
  ]} />

export const VetLabResults = () => <Mine key="l" title="Lab results" noun="lab result" table="lab_results" filter="status" order="test_date" fields={[
  F('test_date', 'Test date', { list: true, required: true, type: 'date' }), pet,
  F('test_type', 'Test', { list: true, required: true }),
  F('status', 'Result', { list: true, required: true, options: ['pending', 'normal', 'abnormal', 'critical'], start: 'pending' }),
  F('interpretation', 'Interpretation', { list: true }),
]} />

export function VetDashboard() {
  const { user } = useApp()
  const [rows, setRows] = useState(null)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('appointments').select('*, pets(pet_name)').eq('vet_id', user.id).order('appointment_date')
    if (error) toast.error(error.message)
    setRows(data || [])
  }, [user.id])
  useEffect(() => { load() }, [load])
  useLive(load)
  const setStatus = async (id, status) => {
    const { data, error } = await supabase.from('appointments').update({ status }).eq('id', id).select('id')
    if (error || !data?.length) return toast.error(error?.message || 'Not updated.')
    toast.success('Updated')
    load()
  }
  const all = rows || []
  const today = all.filter(a => yangonDay(a.appointment_date) === yangonDay() && a.status !== 'cancelled')
  const later = all.filter(a => yangonDay(a.appointment_date) > yangonDay() && ['pending', 'confirmed'].includes(a.status))
  const stats = [
    ['Today', today.length], ['Completed today', today.filter(a => a.status === 'completed').length],
    ['Upcoming', later.length], ['Patients seen', new Set(all.filter(a => a.status === 'completed').map(a => a.pet_id)).size],
  ]
  const NEXT = { pending: ['confirmed', 'Confirm'], confirmed: ['in_progress', 'Start visit'], in_progress: ['completed', 'Complete'] }
  const list = (title, items, empty, dated) => (
    <section className="card">
      <h2 className="font-semibold mb-3">{title}</h2>
      {!rows ? <div className="h-20 animate-pulse rounded-lg bg-white/5" /> : !items.length && <p className="text-sm opacity-60">{empty}</p>}
      {items.map(a => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 py-3 border-t border-white/5 fade-up">
          <b className="text-sm w-24" style={{ color: 'var(--gold)' }}>{dated ? `${yangonDay(a.appointment_date).slice(5)} ` : ''}{time(a.appointment_date)}</b>
          <span className="flex-1 min-w-[140px]">
            <span className="block text-sm font-semibold">{a.pets?.pet_name || 'Pet'}</span>
            <span className="block text-xs opacity-60">{a.service_name} · {a.status.replace('_', ' ')}</span>
          </span>
          {NEXT[a.status] && <button className="btn-primary !px-3" onClick={() => setStatus(a.id, NEXT[a.status][0])}>{NEXT[a.status][1]}</button>}
        </div>
      ))}
    </section>
  )
  return (
    <DashLayout title="Vet dashboard" subtitle={new Date().toLocaleDateString('en-GB', { dateStyle: 'full', timeZone: 'Asia/Yangon' })}>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="font-display text-2xl sm:text-3xl mr-auto">{user.name}</h2>
        <Link to="/dashboard/vet/records" className="btn-primary">+ Add record</Link>
        <Link to="/dashboard/vet/prescriptions" className="btn-ghost">+ Prescription</Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card lift">
            <span className="block font-display text-3xl" style={{ color: 'var(--gold)' }}><CountUp value={value} /></span>
            <span className="text-xs opacity-70">{label}</span>
          </div>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        {list("Today's schedule", today, 'No appointments today.')}
        {list('Upcoming', later.slice(0, 8), 'Nothing booked ahead.', true)}
      </div>
    </DashLayout>
  )
}
