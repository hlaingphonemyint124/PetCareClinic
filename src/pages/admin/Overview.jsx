import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { AdminLayout } from './AdminLayout'
import CountUp from '../../components/shared/CountUp'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'
import { downloadCsv } from '../../lib/csv'

const RANGES = { '7 days': 7, '30 days': 30, '12 months': 365 }
const when = d => new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Yangon' })
const month = d => new Date(d).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'Asia/Yangon' })

// Every figure here is counted from the database
export function AdminDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [range, setRange] = useState('30 days')
  const load = useCallback(async () => {
    const results = await Promise.all([
      supabase.from('payments').select('total_amount,status,created_at,paid_at'),
      supabase.from('appointments').select('id,service_name,status,appointment_date,pets(pet_name)').order('appointment_date', { ascending: false }),
      supabase.from('pets').select('id', { count: 'exact', head: true }),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'owner'),
      supabase.from('vaccinations').select('administered_date'),
    ])
    setError(results.find(r => r.error)?.error.message || '')
    const [pay, visits, pets, clients, shots] = results
    setData({ pay: pay.data || [], visits: visits.data || [], pets: pets.count || 0, clients: clients.count || 0, shots: shots.data || [] })
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)

  const since = Date.now() - RANGES[range] * 864e5
  const inRange = d => { const t = new Date(d).getTime(); return t >= since && t <= Date.now() }
  const paid = (data?.pay || []).filter(p => p.status === 'paid')
  const visits = (data?.visits || []).filter(a => inRange(a.appointment_date))
  const stats = [
    ['Revenue (paid)', paid.filter(p => inRange(p.paid_at || p.created_at)).reduce((s, p) => s + Number(p.total_amount), 0), '฿'],
    ['Appointments', visits.length], ['Vaccinations', (data?.shots || []).filter(v => inRange(v.administered_date)).length],
    ['Pets, all time', data?.pets || 0], ['Clients, all time', data?.clients || 0],
  ]
  const trend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i)
    const key = month(d)
    return { month: key, revenue: paid.filter(p => month(p.paid_at || p.created_at) === key).reduce((s, p) => s + Number(p.total_amount), 0) }
  })
  const mix = Object.entries(visits.reduce((m, a) => ({ ...m, [a.service_name || 'Other']: (m[a.service_name || 'Other'] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 6)

  return (
    <AdminLayout title="Dashboard" subtitle="Live figures from your records">
      {error && <p className="card mb-4" role="alert">Some figures could not load: {error}</p>}
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.keys(RANGES).map(r => <button key={r} className={range === r ? 'btn-primary' : 'btn-ghost'} onClick={() => setRange(r)}>{r}</button>)}
        <button className="btn-ghost sm:ml-auto" disabled={!data} onClick={() => downloadCsv('summary.csv', ['Measure', range], stats.map(s => [s[0], s[1]]))}>Export CSV</button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        {stats.map(([label, value, unit]) => (
          <div key={label} className="card lift">
            <span className="block font-display text-2xl sm:text-3xl" style={{ color: 'var(--gold)' }}>{data ? <>{unit}<CountUp value={value} /></> : '…'}</span>
            <span className="text-xs opacity-70">{label}</span>
          </div>
        ))}
      </div>
      <div className="grid xl:grid-cols-3 gap-4 mb-4">
        <section className="card xl:col-span-2">
          <h2 className="font-semibold mb-3">Paid revenue, last 6 months</h2>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={trend}>
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
              <YAxis width={56} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
              <Tooltip formatter={v => `฿${v.toLocaleString()}`} contentStyle={{ background: 'var(--bg-2)', border: '1px solid var(--border-gold)' }} />
              <Area dataKey="revenue" stroke="#C9A84C" fill="#C9A84C" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <h2 className="font-semibold mb-3">Services booked</h2>
          {!mix.length && <p className="text-sm opacity-60">No appointments in this period.</p>}
          {mix.map(([name, n]) => (
            <div key={name} className="mb-3 text-sm">
              <p className="flex justify-between gap-2"><span className="truncate">{name}</span><b>{n}</b></p>
              <progress className="steps" max={visits.length} value={n} aria-label={name} />
            </div>
          ))}
        </section>
      </div>
      <section className="card">
        <div className="flex justify-between mb-2"><h2 className="font-semibold">Latest appointments</h2><Link className="text-sm underline" to="/dashboard/admin/appointments">View all</Link></div>
        {data && !data.visits.length && <p className="text-sm opacity-60">No appointments yet.</p>}
        {data?.visits.slice(0, 6).map(a => (
          <p key={a.id} className="flex flex-wrap justify-between gap-2 py-2 border-t border-white/5 text-sm">
            <span><b>{a.pets?.pet_name || 'Pet'}</b> · {a.service_name}</span><span className="opacity-70">{when(a.appointment_date)} · {a.status}</span>
          </p>
        ))}
      </section>
    </AdminLayout>
  )
}
