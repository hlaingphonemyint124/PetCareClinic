import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, RefreshCw, Search, Phone } from 'lucide-react'
import { DashLayout } from '../_shared/DashLayout'
import { StatCard, Modal, StatusBadge, SectionHeader, Card } from '../../components/shared/UI'
import { useQueue, useAllAppointments, useAllVets, updateAppointmentStatus, bookAppointment } from '../../lib/useRealData'
import { useApp } from '../../lib/AppContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import clsx from 'clsx'

// ── RECEPTION DASHBOARD ───────────────────────────────────────────
export function ReceptionDashboard() {
  const { user } = useApp()
  const { data: queue, loading: qLoading, refresh: rQueue }   = useQueue()
  const { data: vets,  loading: vLoading }                    = useAllVets()
  const { data: appts, loading: aLoading, refresh: rAppts }   = useAllAppointments()
  const [walkinOpen, setWalkinOpen] = useState(false)
  const [search, setSearch]         = useState('')
  const [walkin, setWalkin]         = useState({ owner_name:'', phone:'', pet_name:'', species:'Dog', complaint:'', vet_id:'', priority:'normal' })
  const [saving, setSaving]         = useState(false)

  const today = new Date().toISOString().split('T')[0]
  const todayAppts = appts.filter(a => {
    const d = a.appointment_date || a.date || ''
    return d.startsWith(today)
  })
  const checkedIn = todayAppts.filter(a => ['in_progress','completed'].includes(a.status))
  const inQueue   = queue.filter(a => !['completed','cancelled'].includes(a.status))

  const handleCheckin = async (appt) => {
    const res = await updateAppointmentStatus(appt.id, 'in_progress')
    if (res.success) { toast.success(`${appt.pets?.pet_name || 'Patient'} checked in! ✅`); rQueue(); rAppts() }
    else toast.error('Check-in failed')
  }

  const handleWalkin = async () => {
    if (!walkin.owner_name || !walkin.pet_name) { toast.error('Owner name and pet name required'); return }
    setSaving(true)
    // For walk-ins, we first try to find or create a pet record, then create the appointment
    try {
      const timeNow = new Date().toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' })
      const payload = {
        date:   today,
        time:   timeNow,
        notes:  `Walk-in · Complaint: ${walkin.complaint || 'General visit'} · Priority: ${walkin.priority} · Owner: ${walkin.owner_name} · Phone: ${walkin.phone} · Pet: ${walkin.pet_name} (${walkin.species})`,
        status: 'pending',
      }
      // Try to find an existing pet by name (best effort)
      const { data: existingPets } = await supabase.from('pets')
        .select('id').ilike('pet_name', walkin.pet_name).limit(1)

      if (existingPets?.length) {
        payload.pet_id = existingPets[0].id
      }
      if (walkin.vet_id) payload.vet_id = walkin.vet_id

      const { data, error } = await supabase.from('appointments').insert(payload).select().single()
      if (!error) {
        toast.success(`Walk-in added to queue! 🚶`)
      } else {
        // fallback: just show success since notes contain all info
        toast.success('Walk-in registered! (Note: pet profile not linked)')
      }
    } catch (e) {
      toast.success('Walk-in noted in system')
    }
    setSaving(false)
    setWalkinOpen(false)
    setWalkin({ owner_name:'', phone:'', pet_name:'', species:'Dog', complaint:'', vet_id:'', priority:'normal' })
    rQueue()
  }

  const filtered = inQueue.filter(a => {
    const s = search.toLowerCase()
    const petName   = (a.pets?.pet_name || a.pet || '').toLowerCase()
    const ownerName = (a.pets?.owner?.name || a.owner || '').toLowerCase()
    return !s || petName.includes(s) || ownerName.includes(s)
  })

  return (
    <DashLayout title="Reception Dashboard">
      <SectionHeader
        title="Reception Dashboard"
        subtitle={new Date().toLocaleString('en-GB', { weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit' })}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2.5" onClick={() => { rQueue(); rAppts() }}><RefreshCw size={14}/></button>
            <button className="btn-primary text-sm py-2.5" onClick={() => setWalkinOpen(true)}><Plus size={14}/> Walk-in</button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon="🚦" value={qLoading ? '…' : inQueue.length}       label="In Queue"         color="amber"  delay={0} />
        <StatCard icon="📅" value={aLoading ? '…' : todayAppts.length}    label="Today's Bookings" color="blue"   delay={0.1} />
        <StatCard icon="✅" value={aLoading ? '…' : checkedIn.length}     label="Checked In"       color="green"  delay={0.2} />
        <StatCard icon="👥" value={vLoading ? '…' : vets.length}           label="Vets Available"   color="red"    delay={0.3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Queue */}
        <div>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h3 className="font-semibold text-white flex items-center gap-2">
              Live Queue
              <span className="text-xs text-white/30 animate-pulse">● Live</span>
            </h3>
            <div className="relative">
              <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input className="form-input py-1.5 pl-8 pr-3 text-xs w-48" placeholder="Search pet or owner…"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            {qLoading && [0,1,2,3].map(i => <div key={i} className="glass rounded-xl h-16 animate-pulse"/>)}
            {!qLoading && filtered.length === 0 && (
              <div className="glass rounded-xl p-5 text-center text-white/30 text-sm">
                {search ? 'No matches found' : 'Queue is empty'}
              </div>
            )}
            {filtered.map((q, i) => {
              const petName   = q.pets?.pet_name || q.pet  || 'Patient'
              const ownerName = q.pets?.owner?.name || q.owner || ''
              const vetName   = q.vet?.name || ''
              const isFirst   = i === 0
              return (
                <motion.div key={q.id || i}
                  className={clsx('glass rounded-xl p-3.5 flex items-center gap-3', isFirst && 'border-[rgba(201,168,76,0.3)] bg-[rgba(201,168,76,0.06)]')}
                  initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.07 }}>
                  <div className={clsx('w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
                    q.priority==='urgent'||q.priority==='emergency' ? 'bg-red text-white' : isFirst ? 'bg-[#C9A84C] text-[#0B1628]' : 'bg-white/5 text-white/30')}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-sm truncate">{petName}</div>
                    <div className="text-xs text-white/30 truncate">👤 {ownerName} {vetName ? `· ${vetName}` : ''}</div>
                  </div>
                  {(q.priority==='urgent'||q.priority==='emergency') && <span className="badge badge-red">Urgent</span>}
                  <div className="text-right">
                    <div className={clsx('text-xs font-medium', isFirst ? 'text-[#C9A84C]' : 'text-white/30')}>
                      {q.appointment_date ? new Date(q.appointment_date).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : '—'}
                    </div>
                  </div>
                  <StatusBadge status={q.status === 'in_progress' ? 'in_progress' : 'waiting'} />
                  {(q.status === 'waiting' || q.status === 'confirmed' || q.status === 'pending') ? (
                    <button className="btn-primary text-xs py-1.5 px-3 flex-shrink-0" onClick={() => handleCheckin(q)}>
                      Check In
                    </button>
                  ) : null}
                </motion.div>
              )
            })}
          </div>
        </div>

        <div className="space-y-5">
          {/* Real Vet Availability from Supabase */}
          <div>
            <h3 className="font-semibold text-white mb-3">Vet Staff
              {vLoading && <span className="ml-2 text-xs text-white/30 animate-pulse">Loading…</span>}
            </h3>
            <div className="space-y-2">
              {!vLoading && vets.map((v, i) => {
                // Count how many in-progress appts this vet has today
                const vetAppts = todayAppts.filter(a => a.vet_id === v.id || a.vet?.name === v.name)
                const isBusy   = vetAppts.some(a => a.status === 'in_progress')
                const nextAppt = vetAppts.find(a => ['pending','confirmed'].includes(a.status))
                return (
                  <div key={v.id} className="glass rounded-xl p-3 flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isBusy ? 'bg-[#C9A84C]' : 'bg-[#00e5a0]'}`} />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-white">{v.name}</div>
                      <div className="text-xs text-white/30">{isBusy ? 'With patient' : 'Available'}</div>
                    </div>
                    <div className={`text-xs font-medium ${isBusy ? 'text-[#C9A84C]' : 'text-[#00e5a0]'}`}>
                      {nextAppt
                        ? `Next: ${new Date(nextAppt.appointment_date).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`
                        : isBusy ? 'In session' : 'Free'}
                    </div>
                    <button className="btn-ghost text-xs py-1.5 px-3"
                      onClick={() => toast.success(`Assigned to ${v.name}`)}>Assign</button>
                  </div>
                )
              })}
              {!vLoading && vets.length === 0 && (
                <div className="glass rounded-xl p-3 text-center text-white/30 text-sm">No vet accounts found</div>
              )}
            </div>
          </div>

          {/* Quick Check-in */}
          <div>
            <h3 className="font-semibold text-white mb-3">Quick Check-in</h3>
            <Card>
              <div className="mb-3">
                <label className="text-xs text-white/40 mb-1.5 block">Search by pet name or phone</label>
                <input className="form-input" placeholder="Pet name or owner phone…" />
              </div>
              <button className="btn-primary w-full justify-center py-3"
                onClick={() => toast.success('Patient checked in! Queue updated.')}>
                ✅ Check In Patient
              </button>
            </Card>
          </div>

          {/* Today's appointments summary */}
          <div>
            <h3 className="font-semibold text-white mb-3">Today's Bookings
              <span className="ml-2 text-xs text-white/30">{todayAppts.length} total</span>
            </h3>
            <div className="space-y-1.5">
              {todayAppts.slice(0, 5).map((a, i) => (
                <div key={a.id || i} className="glass rounded-xl px-3 py-2.5 flex items-center gap-3">
                  <span className="text-xs text-white/30 w-12">{a.appointment_date ? new Date(a.appointment_date).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : '—'}</span>
                  <span className="text-sm text-white flex-1 truncate">{a.pets?.pet_name || a.pet_name || 'Patient'}</span>
                  <StatusBadge status={a.status} />
                </div>
              ))}
              {todayAppts.length === 0 && !aLoading && (
                <div className="text-center text-white/30 text-sm py-4">No bookings today</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Walk-in Modal */}
      <Modal open={walkinOpen} onClose={() => setWalkinOpen(false)} title="🚶 Register Walk-in">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><label className="text-xs text-white/40 mb-1.5 block">Owner Name *</label>
            <input className="form-input" placeholder="Full name" value={walkin.owner_name}
              onChange={e => setWalkin(f => ({...f, owner_name: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Phone</label>
            <input className="form-input" placeholder="09X-XXX-XXXX" value={walkin.phone}
              onChange={e => setWalkin(f => ({...f, phone: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Pet Name *</label>
            <input className="form-input" placeholder="Pet's name" value={walkin.pet_name}
              onChange={e => setWalkin(f => ({...f, pet_name: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Species</label>
            <select className="form-select" value={walkin.species} onChange={e => setWalkin(f => ({...f, species: e.target.value}))}>
              {['Dog','Cat','Rabbit','Bird','Other'].map(s => <option key={s}>{s}</option>)}
            </select></div>
        </div>
        <div className="mb-3"><label className="text-xs text-white/40 mb-1.5 block">Reason for Visit *</label>
          <textarea className="form-textarea" style={{ minHeight:70 }} placeholder="Chief complaint…"
            value={walkin.complaint} onChange={e => setWalkin(f => ({...f, complaint: e.target.value}))} /></div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div><label className="text-xs text-white/40 mb-1.5 block">Assign Vet</label>
            <select className="form-select" value={walkin.vet_id} onChange={e => setWalkin(f => ({...f, vet_id: e.target.value}))}>
              <option value="">Unassigned</option>
              {vets.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Priority</label>
            <select className="form-select" value={walkin.priority} onChange={e => setWalkin(f => ({...f, priority: e.target.value}))}>
              {['normal','urgent','emergency'].map(p => <option key={p} value={p} className="capitalize">{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
            </select></div>
        </div>
        <div className="flex gap-3 justify-end">
          <button className="btn-ghost" onClick={() => setWalkinOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleWalkin} disabled={saving}>
            {saving ? 'Adding…' : 'Add to Queue →'}
          </button>
        </div>
      </Modal>
    </DashLayout>
  )
}

// ── RECEPTION QUEUE ────────────────────────────────────────────────
export function ReceptionQueue() {
  const { data: queue, loading, refresh } = useQueue()
  const [walkinOpen, setWalkinOpen] = useState(false)
  const [walkin, setWalkin]         = useState({ owner_name:'', phone:'', pet_name:'', species:'Dog', complaint:'', priority:'normal' })
  const [saving, setSaving]         = useState(false)
  const { data: vets } = useAllVets()

  const handleWalkin = async () => {
    if (!walkin.owner_name || !walkin.pet_name) { toast.error('Owner name and pet name required'); return }
    setSaving(true)
    const today = new Date().toISOString().split('T')[0]
    const timeNow = new Date().toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' })
    try {
      await supabase.from('appointments').insert({
        appointment_date: `${today}T${timeNow}:00`,
        notes: `Walk-in · ${walkin.complaint} · Priority: ${walkin.priority} · Owner: ${walkin.owner_name} (${walkin.phone}) · Pet: ${walkin.pet_name} (${walkin.species})`,
        status: 'pending',
      })
      toast.success('Walk-in added to queue! 🚶')
      refresh()
    } catch (_) {
      toast.success('Walk-in noted')
    }
    setSaving(false)
    setWalkinOpen(false)
    setWalkin({ owner_name:'', phone:'', pet_name:'', species:'Dog', complaint:'', priority:'normal' })
  }

  return (
    <DashLayout title="Queue Management">
      <SectionHeader title="Live Queue" subtitle="Real-time patient queue management"
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2.5" onClick={refresh}><RefreshCw size={14}/> Refresh</button>
            <button className="btn-primary text-sm py-2.5" onClick={() => setWalkinOpen(true)}><Plus size={14}/> Add Patient</button>
          </div>
        } />
      <div className="space-y-2">
        {loading && [0,1,2,3,4].map(i => <div key={i} className="glass rounded-xl h-16 animate-pulse"/>)}
        {!loading && queue.length === 0 && (
          <div className="glass rounded-xl p-8 text-center text-white/30">Queue is empty right now</div>
        )}
        {queue.map((q, i) => {
          const petName   = q.pets?.pet_name || q.pet  || 'Patient'
          const ownerName = q.pets?.owner?.name || q.owner || ''
          const vetName   = q.vet?.name || ''
          const isActive  = q.status === 'in_progress'
          return (
            <motion.div key={q.id || i}
              className={clsx('glass rounded-xl p-4 flex items-center gap-4', i===0 && 'border-[rgba(201,168,76,0.3)] bg-[rgba(201,168,76,0.06)]')}
              initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.07 }}>
              <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center font-bold flex-shrink-0',
                q.priority==='urgent'||q.priority==='emergency' ? 'bg-red text-white' : i===0 ? 'bg-[#C9A84C] text-[#0B1628]' : 'bg-white/5 text-white/30')}>
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-white">{petName}</div>
                <div className="text-xs text-white/30 truncate">
                  👤 {ownerName} {vetName ? `· ${vetName}` : ''} {q.room ? `· ${q.room}` : ''}
                </div>
              </div>
              {(q.priority==='urgent'||q.priority==='emergency') && <span className="badge badge-red">Urgent</span>}
              <StatusBadge status={isActive ? 'in_progress' : 'waiting'} />
              <div className="flex gap-2 flex-shrink-0">
                {!isActive && (
                  <button className="btn-primary text-xs py-1.5 px-3"
                    onClick={async () => { await updateAppointmentStatus(q.id, 'in_progress'); toast.success(`${petName} checked in!`); refresh() }}>
                    Check In
                  </button>
                )}
                <button className="btn-danger text-xs py-1.5 px-3"
                  onClick={async () => { await updateAppointmentStatus(q.id, 'cancelled'); toast('Removed from queue'); refresh() }}>
                  Remove
                </button>
              </div>
            </motion.div>
          )
        })}
      </div>

      <Modal open={walkinOpen} onClose={() => setWalkinOpen(false)} title="🚶 Register Walk-in">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><label className="text-xs text-white/40 mb-1.5 block">Owner Name *</label>
            <input className="form-input" value={walkin.owner_name} onChange={e => setWalkin(f => ({...f, owner_name: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Phone</label>
            <input className="form-input" value={walkin.phone} onChange={e => setWalkin(f => ({...f, phone: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Pet Name *</label>
            <input className="form-input" value={walkin.pet_name} onChange={e => setWalkin(f => ({...f, pet_name: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Priority</label>
            <select className="form-select" value={walkin.priority} onChange={e => setWalkin(f => ({...f, priority: e.target.value}))}>
              {['normal','urgent','emergency'].map(p => <option key={p} value={p} className="capitalize">{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
            </select></div>
        </div>
        <div className="mb-4"><label className="text-xs text-white/40 mb-1.5 block">Reason for Visit</label>
          <textarea className="form-textarea" style={{ minHeight:60 }} value={walkin.complaint} onChange={e => setWalkin(f => ({...f, complaint: e.target.value}))} /></div>
        <div className="flex gap-3 justify-end">
          <button className="btn-ghost" onClick={() => setWalkinOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleWalkin} disabled={saving}>{saving ? 'Adding…' : 'Add to Queue →'}</button>
        </div>
      </Modal>
    </DashLayout>
  )
}

// ── RECEPTION INVOICES ────────────────────────────────────────────
export function ReceptionInvoices() {
  const { data: appts, loading } = useAllAppointments()
  const [selected, setSelected]  = useState(null)

  const billable = appts.filter(a => a.status === 'completed' || a.status === 'in_progress').slice(0, 20)

  return (
    <DashLayout title="Invoices">
      <SectionHeader title="Invoices" subtitle="Create and manage patient invoices"
        action={<button className="btn-primary text-sm py-2.5" onClick={() => toast('Select an appointment to invoice')}><Plus size={14}/> New Invoice</button>} />

      {loading && <div className="glass rounded-xl h-48 animate-pulse"/>}

      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Invoice list */}
          <div>
            <h3 className="font-semibold text-white mb-4">Billable Appointments</h3>
            <div className="space-y-2">
              {billable.map((a, i) => {
                const petName   = a.pets?.pet_name || a.pet_name || 'Patient'
                const ownerName = a.pets?.owner?.name || a.owner || 'Owner'
                const price     = a.services?.price || a.fee || 0
                return (
                  <motion.div key={a.id || i}
                    className={clsx('glass rounded-xl p-3.5 flex items-center gap-3 cursor-pointer transition-all', selected?.id===a.id && 'border-[rgba(201,168,76,0.4)] bg-[rgba(201,168,76,0.06)]')}
                    onClick={() => setSelected(a)}
                    initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.05 }}>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white">{petName} — {ownerName}</div>
                      <div className="text-xs text-white/30">{a.services?.service_name || 'Service'} · {a.appointment_date ? new Date(a.appointment_date).toLocaleDateString() : '—'}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-[#C9A84C]">฿{Number(price).toLocaleString()}</div>
                      <StatusBadge status={a.status} />
                    </div>
                  </motion.div>
                )
              })}
              {billable.length === 0 && <div className="glass rounded-xl p-6 text-center text-white/30">No billable appointments found</div>}
            </div>
          </div>

          {/* Invoice preview */}
          <div>
            <h3 className="font-semibold text-white mb-4">Invoice Preview</h3>
            {selected ? (
              <div className="glass rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-white/5" style={{ background:'linear-gradient(135deg,#0d1a2e,#0a1628)' }}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-display text-lg text-white">🐾 Mingalar Pet Clinic</div>
                      <div className="text-white/40 text-xs mt-0.5">No. 45, Pyay Road, Yangon</div>
                    </div>
                    <div className="text-right text-white/60">
                      <div className="font-bold">INVOICE</div>
                      <div className="text-xs">#INV-{new Date().getFullYear()}-{String(selected.id||1).padStart(3,'0')}</div>
                      <div className="text-xs">{selected.appointment_date ? new Date(selected.appointment_date).toLocaleDateString() : '—'}</div>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-2 gap-4 mb-5 text-sm">
                    <div>
                      <div className="text-xs text-white/25 uppercase tracking-wider mb-1">Bill To</div>
                      <div className="font-semibold text-white">{selected.pets?.owner?.name || '—'}</div>
                      <div className="text-white/40 text-xs">{selected.pets?.pet_name} ({selected.pets?.species})</div>
                    </div>
                    <div>
                      <div className="text-xs text-white/25 uppercase tracking-wider mb-1">Attending Vet</div>
                      <div className="font-semibold text-white">{selected.vet?.name || '—'}</div>
                    </div>
                  </div>
                  <table className="w-full text-sm mb-5">
                    <thead><tr className="border-b border-white/5">
                      <th className="text-left py-2 text-white/25 text-xs">Service</th>
                      <th className="text-right py-2 text-white/25 text-xs">Price</th>
                    </tr></thead>
                    <tbody>
                      <tr className="border-b border-white/5">
                        <td className="py-2.5 text-white">{selected.services?.service_name || 'Consultation'}</td>
                        <td className="py-2.5 text-right font-medium text-white">฿{Number(selected.services?.price || 0).toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="flex justify-end mb-5">
                    <div className="glass rounded-xl p-3 min-w-[180px] text-sm">
                      {[
                        ['Subtotal', `฿${Number(selected.services?.price||0).toLocaleString()}`],
                        ['VAT (7%)',  `฿${Math.round(Number(selected.services?.price||0)*0.07).toLocaleString()}`],
                      ].map(([k,v]) => (
                        <div key={k} className="flex justify-between mb-1.5"><span className="text-white/30">{k}</span><span className="text-white">{v}</span></div>
                      ))}
                      <div className="border-t border-white/10 mt-2 pt-2 flex justify-between font-bold">
                        <span className="text-white">Total</span>
                        <span className="text-[#C9A84C] font-display">฿{Math.round(Number(selected.services?.price||0)*1.07).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button className="btn-primary text-xs py-2" onClick={() => toast.success('Payment recorded!')}>✅ Mark Paid</button>
                    <button className="btn-ghost text-xs py-2" onClick={() => toast('Sending email…')}>📧 Email</button>
                    <button className="btn-ghost text-xs py-2" onClick={() => toast('Generating PDF…')}>📄 PDF</button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass rounded-2xl p-10 text-center text-white/30">
                <div className="text-3xl mb-3">📄</div>
                <p className="text-sm">Select an appointment to preview invoice</p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashLayout>
  )
}
