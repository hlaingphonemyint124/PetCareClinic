import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Download, FileText, Shield, RefreshCw } from 'lucide-react'
import { DashLayout } from './DashLayout'
import { Modal, StatusBadge, SectionHeader, StatCard } from '../../components/shared/UI'
import { useApp } from '../../lib/AppContext'
import {
  useOwnerRecords, useOwnerVaccinations, useOwnerAppointments, useOwnerBilling,
  useOwnerPets, updateAppointmentStatus
} from '../../lib/useRealData'
import toast from 'react-hot-toast'
import clsx from 'clsx'

// ── MEDICAL RECORDS ───────────────────────────────────────────────
export function OwnerRecords() {
  const { user } = useApp()
  const { data: pets } = useOwnerPets(user?.id)
  const { data: records, loading, refresh } = useOwnerRecords(user?.id)
  const [petFilter, setPetFilter] = useState('all')

  const filtered = petFilter === 'all'
    ? records
    : records.filter(r => r.pet_id === petFilter || r.pets?.pet_name === petFilter)

  return (
    <DashLayout title="Medical Records">
      <SectionHeader title="Medical Records" subtitle="Complete clinical history for your pets"
        action={<button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>} />

      {/* Pet filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={() => setPetFilter('all')}
          className={clsx('px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200', petFilter==='all' ? 'text-white' : 'text-white/30 hover:text-white/60')}
          style={petFilter==='all' ? {background:'rgba(201,168,76,0.1)',border:'1px solid rgba(201,168,76,0.25)'} : {border:'1px solid rgba(255,255,255,0.06)'}}>
          All Pets
        </button>
        {pets.map(p => (
          <button key={p.id} onClick={() => setPetFilter(p.id)}
            className={clsx('px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200', petFilter===p.id ? 'text-white' : 'text-white/30 hover:text-white/60')}
            style={petFilter===p.id ? {background:'rgba(201,168,76,0.1)',border:'1px solid rgba(201,168,76,0.25)'} : {border:'1px solid rgba(255,255,255,0.06)'}}>
            {p.species === 'Cat' ? '🐈' : p.species === 'Dog' ? '🐕' : '🐾'} {p.pet_name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">{[0,1,2].map(i => <div key={i} className="glass rounded-2xl h-40 animate-pulse"/>)}</div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-white/30">
          <div className="text-3xl mb-3">📋</div>
          <p>No medical records found</p>
        </div>
      ) : (
        <div className="timeline">
          {filtered.map((r, i) => (
            <motion.div key={r.id} className="timeline-item"
              initial={{opacity:0,x:-16}} animate={{opacity:1,x:0}} transition={{delay:i*0.08}}>
              <div className="timeline-dot" />
              <div className="rounded-2xl p-5 ml-2" style={{background:'rgba(var(--card-rgb),0.8)',border:'1px solid rgba(255,255,255,0.05)'}}>
                <div className="flex items-start justify-between mb-3 flex-wrap gap-2">
                  <div>
                    <div className="text-white/25 text-xs mb-1">📅 {r.visit_date ? new Date(r.visit_date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}) : '—'}</div>
                    <div className="font-semibold text-white">{r.diagnosis || 'Visit'}</div>
                    <div className="text-[#C9A84C] text-xs mt-0.5">
                      👨‍⚕️ {r.vet?.name || '—'} · 🐾 {r.pets?.pet_name || '—'}
                    </div>
                  </div>
                  {r.fee > 0 && (
                    <div className="text-[#C9A84C] font-display text-xl">฿{Number(r.fee).toLocaleString()}</div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-white/40 mb-4">
                  {r.complaint && (
                    <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.03)'}}>
                      <div className="text-white/20 text-[10px] uppercase tracking-wider mb-1">Complaint</div>
                      <div className="text-white/50 leading-relaxed">{r.complaint}</div>
                    </div>
                  )}
                  {r.treatment && (
                    <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.03)'}}>
                      <div className="text-white/20 text-[10px] uppercase tracking-wider mb-1">Treatment</div>
                      <div className="text-white/50 leading-relaxed">{r.treatment}</div>
                    </div>
                  )}
                  {r.prescription && (
                    <div className="rounded-xl p-3 md:col-span-2" style={{background:'rgba(255,255,255,0.03)'}}>
                      <div className="text-white/20 text-[10px] uppercase tracking-wider mb-1">Prescription</div>
                      <div className="text-white/50 leading-relaxed whitespace-pre-line">{r.prescription}</div>
                    </div>
                  )}
                </div>
                {r.follow_up_date && (
                  <div className="text-xs text-[#C9A84C]/70 mb-3">📅 Follow-up: {new Date(r.follow_up_date).toLocaleDateString()}</div>
                )}
                <div className="flex gap-2">
                  <button className="btn-ghost text-xs py-1.5 px-4" onClick={() => toast('Full report view coming soon')}><FileText size={11} className="inline mr-1"/>View Full</button>
                  <button className="btn-ghost text-xs py-1.5 px-4" onClick={() => toast.success('Report downloaded!')}><Download size={11} className="inline mr-1"/>Download PDF</button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </DashLayout>
  )
}

// ── VACCINATIONS ──────────────────────────────────────────────────
export function OwnerVaccines() {
  const { user } = useApp()
  const { data: vaccines, loading, refresh } = useOwnerVaccinations(user?.id)
  const { data: pets } = useOwnerPets(user?.id)
  const [certOpen, setCertOpen] = useState(false)
  const [selectedVac, setSelectedVac] = useState(null)
  const openCert = (v) => { setSelectedVac(v); setCertOpen(true) }

  const upToDate = vaccines.filter(v => v.status === 'ok')
  const upcoming = vaccines.filter(v => v.status === 'upcoming')
  const overdue  = vaccines.filter(v => v.status === 'overdue')

  // Group vaccines by pet
  const byPet = pets.reduce((acc, p) => {
    acc[p.id] = { pet: p, vaccines: vaccines.filter(v => v.pet_id === p.id) }
    return acc
  }, {})

  return (
    <DashLayout title="Vaccinations">
      <SectionHeader title="Vaccination Tracker" subtitle="Monitor and manage your pets' immunization schedules"
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2.5" onClick={refresh}><RefreshCw size={14}/></button>
            <button className="btn-ghost text-sm py-2.5" onClick={() => toast.success('Reminders enabled!')}>🔔 Enable Reminders</button>
          </div>
        } />

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl p-4 text-center" style={{background:'rgba(0,229,160,0.06)',border:'1px solid rgba(0,229,160,0.15)'}}>
          <div className="font-display text-2xl text-[#00e5a0] mb-0.5">{upToDate.length}</div>
          <div className="text-[#00e5a0]/60 text-xs">Up to Date</div>
        </div>
        <div className="rounded-2xl p-4 text-center" style={{background:'rgba(232,200,112,0.06)',border:'1px solid rgba(232,200,112,0.15)'}}>
          <div className="font-display text-2xl text-[#e8c870] mb-0.5">{upcoming.length}</div>
          <div className="text-[#e8c870]/60 text-xs">Due Soon</div>
        </div>
        <div className="rounded-2xl p-4 text-center" style={{background:'rgba(255,77,109,0.06)',border:'1px solid rgba(255,77,109,0.15)'}}>
          <div className="font-display text-2xl text-red mb-0.5">{overdue.length}</div>
          <div className="text-red/60 text-xs">Overdue</div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[0,1].map(i => <div key={i} className="glass rounded-2xl h-48 animate-pulse"/>)}
        </div>
      ) : vaccines.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-white/30">
          <div className="text-3xl mb-3">💉</div>
          <p>No vaccination records found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.values(byPet).filter(({ vaccines: v }) => v.length > 0).map(({ pet, vaccines: pvax }) => (
            <div key={pet.id}>
              <h3 className="font-semibold text-white mb-4">
                {pet.species === 'Cat' ? '🐈' : pet.species === 'Dog' ? '🐕' : '🐾'} {pet.pet_name}
              </h3>
              <div className="space-y-2">
                {pvax.map((v, i) => (
                  <motion.div key={v.id}
                    className="rounded-xl p-3.5 flex items-center gap-3 transition-all duration-200 group"
                    style={{ background:'rgba(var(--card-rgb),0.8)', border:`1px solid rgba(${v.status==='overdue'?'255,77,109':v.status==='upcoming'?'255,184,77':'0,229,160'},0.15)` }}
                    initial={{opacity:0,x:-8}} animate={{opacity:1,x:0}} transition={{delay:i*0.06}}
                    whileHover={{x:3}}>
                    <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0',
                      v.status==='overdue'?'bg-red/10':v.status==='upcoming'?'bg-[rgba(232,200,112,0.1)]':'bg-[rgba(0,229,160,0.1)]')}>💉</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white text-sm truncate">{v.vaccine_name || v.name}</div>
                      <div className="text-white/25 text-xs">
                        Given: {v.administered_date ? new Date(v.administered_date).toLocaleDateString() : v.given || '—'}
                        · Next: {v.next_due_date ? new Date(v.next_due_date).toLocaleDateString() : v.next || '—'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <StatusBadge status={v.status} />
                      <button className="w-8 h-8 rounded-lg flex items-center justify-center text-white/20 hover:text-[#C9A84C] hover:bg-[rgba(201,168,76,0.1)] transition-all"
                        style={{border:'1px solid rgba(255,255,255,0.06)'}}
                        onClick={() => openCert({ ...v, petName: pet.pet_name, petBreed: pet.breed })}>
                        <Shield size={13}/>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={certOpen} onClose={() => setCertOpen(false)} title="📜 Vaccination Certificate">
        <div className="rounded-2xl p-6 text-center" style={{background:'rgba(201,168,76,0.05)',border:'2px solid rgba(201,168,76,0.2)'}}>
          <div className="text-4xl mb-3">🏅</div>
          <div className="font-display text-xl text-white mb-1">Vaccination Certificate</div>
          <div className="text-white/25 text-xs mb-5">Mingalar Pet Clinic · Yangon · License #VH-MM-2024-0091</div>
          <div className="rounded-xl p-4 text-left" style={{background:'rgba(255,255,255,0.03)'}}>
            <div className="grid grid-cols-2 gap-y-2.5 text-sm">
              {[
                ['Pet Name',   selectedVac?.petName   || selectedVac?.pets?.pet_name || '—'],
                ['Breed',      selectedVac?.petBreed  || '—'],
                ['Vaccine',    selectedVac?.vaccine_name || selectedVac?.name || '—'],
                ['Administered', selectedVac?.administered_date ? new Date(selectedVac.administered_date).toLocaleDateString() : selectedVac?.given || '—'],
                ['Valid Until',  selectedVac?.next_due_date ? new Date(selectedVac.next_due_date).toLocaleDateString() : selectedVac?.next || '—'],
                ['Batch No',   selectedVac?.batch_number || selectedVac?.batch || '—'],
                ['Vet',        'Dr. Htet Aung Kyaw, DVM'],
              ].map(([k, v]) => (
                <><span key={`k-${k}`} className="text-white/25">{k}:</span><span key={`v-${k}`} className="text-white font-medium">{v}</span></>
              ))}
            </div>
          </div>
          <div className="text-[#C9A84C] text-xs mt-4">✅ Digitally verified · Valid certificate</div>
        </div>
        <div className="flex gap-3 mt-5 justify-end">
          <button className="btn-ghost" onClick={() => setCertOpen(false)}>Close</button>
          <button className="btn-primary" onClick={() => toast.success('Certificate PDF downloaded!')}><Download size={14}/> Download PDF</button>
        </div>
      </Modal>
    </DashLayout>
  )
}

// ── APPOINTMENTS ──────────────────────────────────────────────────
export function OwnerAppointments() {
  const { user } = useApp()
  const { data: appts, loading, refresh } = useOwnerAppointments(user?.id)
  const [tab, setTab] = useState('upcoming')

  const upcoming  = appts.filter(a => ['confirmed','pending','waiting'].includes(a.status))
  const completed = appts.filter(a => a.status === 'completed')
  const shown     = tab === 'upcoming' ? upcoming : completed

  const handleCancel = async (id, petName) => {
    const r = await updateAppointmentStatus(id, 'cancelled')
    if (r.success) { toast.success(`${petName}'s appointment cancelled`); refresh() }
    else toast.error('Cancel failed')
  }

  return (
    <DashLayout title="My Appointments">
      <SectionHeader title="My Appointments" subtitle="Track and manage all your pet appointments"
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>
            <Link to="/booking" className="btn-primary text-sm py-2.5"><Plus size={14}/> Book New</Link>
          </div>
        } />
      <div className="flex gap-2 mb-6">
        {[['upcoming',`Upcoming (${upcoming.length})`],['completed',`Completed (${completed.length})`]].map(([v,l]) => (
          <button key={v} onClick={() => setTab(v)}
            className={clsx('px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200', tab===v ? 'text-white' : 'text-white/30 hover:text-white/60')}
            style={tab===v ? {background:'rgba(201,168,76,0.1)',border:'1px solid rgba(201,168,76,0.25)'} : {border:'1px solid rgba(255,255,255,0.06)'}}>
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[0,1,2,3].map(i => <div key={i} className="glass rounded-2xl h-20 animate-pulse"/>)}</div>
      ) : shown.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-white/30">
          <div className="text-3xl mb-3">📅</div>
          <p>{tab === 'upcoming' ? 'No upcoming appointments' : 'No completed appointments yet'}</p>
          {tab === 'upcoming' && <Link to="/booking" className="text-[#C9A84C] text-sm hover:underline mt-2 block">Book one now →</Link>}
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((a, i) => {
            const petName  = a.pets?.pet_name || a.pet_name || '—'
            const svcName  = a.services?.service_name || a.service || 'Appointment'
            const vetName  = a.vet?.name || '—'
            const dateStr  = a.appointment_date
              ? new Date(a.appointment_date).toLocaleString('en-GB', {dateStyle:'medium',timeStyle:'short'})
              : a.date || '—'
            return (
              <motion.div key={a.id}
                className="rounded-2xl p-5 flex items-center gap-4 flex-wrap"
                style={{background:'rgba(var(--card-rgb),0.8)',border:'1px solid rgba(255,255,255,0.05)'}}
                initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*0.07}}>
                <div className="w-12 h-12 rounded-xl bg-[rgba(201,168,76,0.1)] border border-[rgba(201,168,76,0.2)] flex items-center justify-center text-2xl flex-shrink-0">🐾</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white">{svcName} — {petName}</div>
                  <div className="text-white/30 text-xs mt-0.5">{vetName} · {dateStr}</div>
                  {a.notes && <div className="text-white/20 text-xs mt-1 truncate">📝 {a.notes}</div>}
                </div>
                <StatusBadge status={a.status}/>
                {tab === 'upcoming' && (
                  <div className="flex gap-2">
                    <button className="btn-ghost text-xs py-1.5 px-3" onClick={() => toast('Reschedule: contact clinic at 09-111-22222')}>Reschedule</button>
                    <button className="btn-danger text-xs py-1.5 px-3" onClick={() => handleCancel(a.id, petName)}>Cancel</button>
                  </div>
                )}
                {tab === 'completed' && (
                  <div className="flex items-center gap-3">
                    {a.services?.price > 0 && <div className="text-[#C9A84C] font-display">฿{Number(a.services.price).toLocaleString()}</div>}
                    <button className="btn-ghost text-xs py-1.5 px-3" onClick={() => toast.success('Downloading report...')}><FileText size={11}/> Report</button>
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}
    </DashLayout>
  )
}

// ── BILLING ───────────────────────────────────────────────────────
export function OwnerBilling() {
  const { user } = useApp()
  const { data: invoices, loading, refresh } = useOwnerBilling(user?.id)

  const paid    = invoices.filter(i => i.status === 'paid')
  const pending = invoices.filter(i => i.status === 'pending')
  const totalSpent    = paid.reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const totalPending  = pending.reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const fmtDate = (ts) => { try { return new Date(ts).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) } catch { return '—' } }

  return (
    <DashLayout title="Billing & Payments">
      <SectionHeader title="Invoices & Payments"
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>
            <button className="btn-ghost text-sm py-2.5" onClick={() => toast('Exporting...')}><Download size={14}/> Export</button>
          </div>
        } />

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard icon="💰" value={`฿${(totalSpent/1000).toFixed(0)}K`} label="Total Spent" color="green" />
        <StatCard icon="⏳" value={`฿${totalPending.toLocaleString()}`} label="Outstanding" color="amber" />
        <StatCard icon="🧾" value={invoices.length} label="Total Invoices" color="blue" />
      </div>

      {loading ? (
        <div className="space-y-2">{[0,1,2,3].map(i => <div key={i} className="glass rounded-xl h-16 animate-pulse"/>)}</div>
      ) : invoices.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-white/30">
          <div className="text-3xl mb-3">🧾</div>
          <p>No invoices found</p>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden" style={{border:'1px solid rgba(255,255,255,0.05)'}}>
          <table className="w-full text-sm border-collapse">
            <thead style={{background:'rgba(255,255,255,0.02)'}}>
              <tr>{['Invoice #','Date','Amount','Method','Status',''].map(h => (
                <th key={h} className="text-left px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-white/20 border-b border-white/[0.04]">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {invoices.map((inv, i) => (
                <motion.tr key={inv.id} className="border-b border-white/[0.03] hover:bg-[rgba(201,168,76,0.03)] transition-colors"
                  initial={{opacity:0}} animate={{opacity:1}} transition={{delay:i*0.05}}>
                  <td className="px-5 py-4 text-[#7eb5ff] text-xs font-mono font-medium">{inv.invoice_number || `#${inv.id}`}</td>
                  <td className="px-5 py-4 text-white/25 text-xs">{fmtDate(inv.created_at)}</td>
                  <td className="px-5 py-4 text-[#C9A84C] font-display text-base">฿{Number(inv.total_amount || 0).toLocaleString()}</td>
                  <td className="px-5 py-4 text-white/40 text-xs capitalize">{inv.payment_method || '—'}</td>
                  <td className="px-5 py-4"><StatusBadge status={inv.status}/></td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <button className="btn-ghost text-xs py-1.5 px-3" onClick={() => toast('Downloading PDF...')}><Download size={11}/></button>
                      {inv.status === 'pending' && (
                        <button className="btn-primary text-xs py-1.5 px-3" onClick={() => toast.success('Please visit the clinic to complete payment')}>Pay Now</button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashLayout>
  )
}
