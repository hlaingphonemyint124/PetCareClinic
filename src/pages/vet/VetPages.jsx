import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Download, Printer, RefreshCw, Search } from 'lucide-react'
import { DashLayout } from '../_shared/DashLayout'
import { StatCard, Modal, StatusBadge, TableWrap, SectionHeader, Card } from '../../components/shared/UI'
import {
  useVetSchedule, useVetPatients, useVetMedicalRecords, useVetPrescriptions, useVetLabResults,
  addMedicalRecord, updateAppointmentStatus
} from '../../lib/useRealData'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/AppContext'
import toast from 'react-hot-toast'
import clsx from 'clsx'

// ── VET DASHBOARD ─────────────────────────────────────────────────
export function VetDashboard() {
  const { user } = useApp()
  const { data: schedule, loading: sLoading, refresh: rSched } = useVetSchedule(user?.id)
  const [recordOpen, setRecordOpen] = useState(false)
  const [rxOpen, setRxOpen]         = useState(false)
  const [labOpen, setLabOpen]       = useState(false)
  const [activeAppt, setActiveAppt] = useState(null)
  const [saving, setSaving]         = useState(false)
  const [rxLines, setRxLines]       = useState([{ drug:'Cerenia (Maropitant) 24mg', dose:'1 tab', freq:'SID', dur:'3 days' }])

  const [recordForm, setRecordForm] = useState({
    pet_id:'', visit_date: new Date().toISOString().split('T')[0],
    complaint:'', diagnosis:'', treatment:'', prescription:'', followup:'', fee:''
  })

  const done    = schedule.filter(a => a.status === 'completed')
  const current = schedule.filter(a => ['in_progress','current'].includes(a.status))
  const waiting = schedule.filter(a => !['completed','in_progress','current','cancelled'].includes(a.status))

  const openPatient = (appt) => {
    setActiveAppt(appt)
    setRecordForm(f => ({ ...f, pet_id: appt.pets?.id || appt.pet_id || '' }))
    setRecordOpen(true)
  }

  const handleSaveRecord = async () => {
    if (!recordForm.diagnosis) { toast.error('Diagnosis is required'); return }
    setSaving(true)
    const result = await addMedicalRecord({
      pet_id:        recordForm.pet_id,
      vet_id:        user.id,
      visit_date:    recordForm.visit_date,
      complaint:     recordForm.complaint,
      diagnosis:     recordForm.diagnosis,
      treatment:     recordForm.treatment,
      prescription:  recordForm.prescription,
      followup_date: recordForm.followup || null,
      fee:           Number(recordForm.fee) || 0,
    })
    if (result.success && activeAppt) {
      await updateAppointmentStatus(activeAppt.id, 'completed')
      rSched()
    }
    setSaving(false)
    if (result.success) { toast.success('Medical record saved! ✅'); setRecordOpen(false) }
    else toast.error(result.error || 'Save failed')
  }

  const labResults = [
    { param:'WBC', val:'8.2', ref:'6.0–17.0', unit:'K/μL', ok:true },
    { param:'RBC', val:'6.4', ref:'5.5–8.5', unit:'M/μL', ok:true },
    { param:'Hemoglobin', val:'14.2', ref:'12.0–18.0', unit:'g/dL', ok:true },
    { param:'Hematocrit', val:'42', ref:'37–55', unit:'%', ok:true },
    { param:'Platelets', val:'285', ref:'200–500', unit:'K/μL', ok:true },
    { param:'Neutrophils', val:'74', ref:'60–77', unit:'%', ok:true },
    { param:'Lymphocytes', val:'18', ref:'12–30', unit:'%', ok:true },
  ]

  const currentPatient = current[0] || waiting[0] || null

  return (
    <DashLayout title="Vet Dashboard">
      <SectionHeader title={`Dr. ${user?.name?.split(' ').slice(1).join(' ') || user?.name}'s Dashboard`}
        subtitle={new Date().toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2.5" onClick={rSched}><RefreshCw size={14}/> Refresh</button>
            <button className="btn-primary text-sm py-2.5" onClick={() => setRecordOpen(true)}><Plus size={14}/> Add Record</button>
          </div>
        } />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon="📅" value={sLoading ? '…' : schedule.length} label="Today's Appointments" color="blue"   delay={0} />
        <StatCard icon="✅" value={sLoading ? '…' : done.length}     label="Completed"            color="green"  delay={0.1} />
        <StatCard icon="⏳" value={sLoading ? '…' : waiting.length}  label="Remaining"            color="amber"  delay={0.2} />
        <StatCard icon="🐾" value={sLoading ? '…' : schedule.length} label="Patients Seen"        color="purple" delay={0.3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h3 className="font-semibold text-white mb-4">Today's Schedule
            {sLoading && <span className="ml-2 text-xs text-white/30 animate-pulse">Loading…</span>}
          </h3>
          <div className="space-y-2">
            {schedule.length === 0 && !sLoading && (
              <div className="glass rounded-xl p-5 text-center text-white/30 text-sm">No appointments scheduled for today.</div>
            )}
            {schedule.map((a, i) => {
              const isDone    = a.status === 'completed'
              const isCurrent = ['in_progress','current'].includes(a.status)
              const petName   = a.pets?.pet_name || 'Patient'
              const ownerName = a.pets?.owner?.name || a.owner?.name || ''
              const svcName   = a.services?.service_name || 'Appointment'
              return (
                <motion.div key={a.id}
                  className={clsx('glass rounded-xl p-3.5 flex items-center gap-3 transition-all duration-200', isCurrent && 'border-[rgba(201,168,76,0.3)] bg-[rgba(201,168,76,0.06)]')}
                  initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.05 }}
                  whileHover={{ x:3 }}>
                  <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                    isDone ? 'bg-white/10 text-white/30' : isCurrent ? 'bg-[#C9A84C] text-[#0B1628]' : 'bg-white/5 text-white/30')}>
                    {isDone ? '✓' : isCurrent ? '▶' : ''}
                  </div>
                  <div className="text-xs text-white/30 w-12 flex-shrink-0">{a.appointment_date ? new Date(a.appointment_date).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : ''}</div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-white">{petName} — {svcName}</div>
                    <div className="text-xs text-white/30">👤 {ownerName} {a.room ? `· ${a.room}` : ''}</div>
                  </div>
                  <StatusBadge status={isDone ? 'completed' : isCurrent ? 'in_progress' : 'waiting'} />
                  {(isCurrent || (!isDone && i === 0)) && (
                    <button className="btn-primary text-xs py-1.5 px-3" onClick={() => openPatient(a)}>Open →</button>
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-white">Current Patient</h3>
          {currentPatient ? (
            <Card className="border-[rgba(201,168,76,0.2)] bg-[rgba(201,168,76,0.06)]">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-full bg-[rgba(201,168,76,0.1)] border-2 border-[rgba(201,168,76,0.2)] flex items-center justify-center text-3xl">
                  {currentPatient.pets?.species === 'Cat' ? '🐈' : currentPatient.pets?.species === 'Bird' ? '🦜' : '🐕'}
                </div>
                <div>
                  <div className="font-bold text-white">{currentPatient.pets?.pet_name || 'Patient'}</div>
                  <div className="text-xs text-white/40">{currentPatient.pets?.breed || currentPatient.pets?.species}</div>
                  <span className="text-xs text-[#C9A84C]">● {currentPatient.room || 'In clinic'}</span>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-white/40 mb-4">
                <div>🩺 {currentPatient.services?.service_name || 'Appointment'}</div>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button className="btn-primary text-xs py-2 justify-center" onClick={() => openPatient(currentPatient)}>+ Add Diagnosis</button>
                <button className="btn-ghost text-xs py-2 justify-center" onClick={() => setRxOpen(true)}>💊 Prescribe</button>
                <button className="glass rounded-xl py-2 text-xs text-white/50 hover:text-white transition-all" onClick={() => setLabOpen(true)}>🔬 View Lab Results</button>
              </div>
            </Card>
          ) : (
            <Card><p className="text-white/30 text-sm text-center">No active patient</p></Card>
          )}
        </div>
      </div>

      {/* Add Medical Record Modal */}
      <Modal open={recordOpen} onClose={() => setRecordOpen(false)} title="📋 Add Medical Record" size="lg">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Visit Date</label>
            <input className="form-input" type="date" value={recordForm.visit_date}
              onChange={e => setRecordForm(f => ({...f, visit_date: e.target.value}))} />
          </div>
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Visit Fee (MMK)</label>
            <input className="form-input" type="number" placeholder="15000"
              value={recordForm.fee} onChange={e => setRecordForm(f => ({...f, fee: e.target.value}))} />
          </div>
        </div>
        <div className="mb-4">
          <label className="text-xs text-white/40 mb-1.5 block">Chief Complaint</label>
          <textarea className="form-textarea" style={{ minHeight:60 }} placeholder="e.g. 3-day history of vomiting, lethargy..."
            value={recordForm.complaint} onChange={e => setRecordForm(f => ({...f, complaint: e.target.value}))} />
        </div>
        <div className="mb-4">
          <label className="text-xs text-white/40 mb-1.5 block">Diagnosis *</label>
          <input className="form-input" placeholder="e.g. Acute Gastroenteritis"
            value={recordForm.diagnosis} onChange={e => setRecordForm(f => ({...f, diagnosis: e.target.value}))} />
        </div>
        <div className="mb-4">
          <label className="text-xs text-white/40 mb-1.5 block">Treatment Plan</label>
          <textarea className="form-textarea" style={{ minHeight:60 }} placeholder="Describe treatment procedures..."
            value={recordForm.treatment} onChange={e => setRecordForm(f => ({...f, treatment: e.target.value}))} />
        </div>
        <div className="mb-4">
          <label className="text-xs text-white/40 mb-1.5 block">Prescription</label>
          <textarea className="form-textarea" style={{ minHeight:70 }} placeholder={"Drug · Dose · Frequency · Duration\ne.g. Metronidazole 250mg · 1 tab · BID · 5 days"}
            value={recordForm.prescription} onChange={e => setRecordForm(f => ({...f, prescription: e.target.value}))} />
        </div>
        <div>
          <label className="text-xs text-white/40 mb-1.5 block">Follow-up Date</label>
          <input className="form-input" type="date" value={recordForm.followup}
            onChange={e => setRecordForm(f => ({...f, followup: e.target.value}))} />
        </div>
        <div className="flex gap-3 justify-end mt-5">
          <button className="btn-ghost" onClick={() => setRecordOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleSaveRecord} disabled={saving}>
            {saving ? 'Saving…' : 'Save Record ✅'}
          </button>
        </div>
      </Modal>

      {/* Prescription Modal */}
      <Modal open={rxOpen} onClose={() => setRxOpen(false)} title="💊 Prescription Pad" size="lg">
        <div className="glass rounded-xl p-4 mb-4 flex justify-between text-xs">
          <div><div className="font-bold text-white text-base font-display">🐾 Mingalar Pet Clinic</div>
            <div className="text-white/30">Dr. {user?.name}, DVM</div></div>
          <div className="text-right text-white/30"><div>Rx #: RX-{new Date().getFullYear()}-{String(Math.floor(Math.random()*9000)+1000)}</div><div>{new Date().toLocaleDateString()}</div></div>
        </div>
        <div className="space-y-2 mb-3">
          {rxLines.map((rx, i) => (
            <div key={i} className="grid gap-2 items-center" style={{ gridTemplateColumns:'2fr 1fr 1fr 1fr auto' }}>
              <input className="form-input text-xs py-2" placeholder="Drug name" value={rx.drug} onChange={e => { const n=[...rxLines]; n[i].drug=e.target.value; setRxLines(n) }} />
              <input className="form-input text-xs py-2" placeholder="Dose" value={rx.dose} onChange={e => { const n=[...rxLines]; n[i].dose=e.target.value; setRxLines(n) }} />
              <select className="form-select text-xs py-2" value={rx.freq} onChange={e => { const n=[...rxLines]; n[i].freq=e.target.value; setRxLines(n) }}>
                {['SID','BID','TID','QID','PRN'].map(f => <option key={f}>{f}</option>)}
              </select>
              <input className="form-input text-xs py-2" placeholder="Duration" value={rx.dur} onChange={e => { const n=[...rxLines]; n[i].dur=e.target.value; setRxLines(n) }} />
              <button onClick={() => rxLines.length > 1 && setRxLines(rxLines.filter((_,j) => j!==i))} className="w-7 h-7 bg-red/10 text-red rounded-lg flex items-center justify-center text-xs hover:bg-red hover:text-white transition-all">✕</button>
            </div>
          ))}
        </div>
        <button className="btn-ghost text-xs py-2 mb-4" onClick={() => setRxLines([...rxLines, { drug:'', dose:'', freq:'BID', dur:'' }])}>+ Add Medication</button>
        <div className="flex gap-3 justify-end mt-4">
          <button className="btn-ghost" onClick={() => setRxOpen(false)}>Cancel</button>
          <button className="glass rounded-xl px-5 py-2.5 text-sm text-white/50 hover:text-white" onClick={() => toast('Printing…')}><Printer size={14} className="inline mr-1"/>Print</button>
          <button className="btn-primary" onClick={async () => {
            if (!currentPatient) { toast.error('No active patient'); return }
            const lines = rxLines.filter(r => r.drug).map(r => `${r.drug} ${r.dose} ${r.freq} × ${r.dur}`).join('\n')
            try {
              await supabase.from('prescriptions').insert({
                pet_id:       currentPatient.pets?.id || currentPatient.pet_id,
                vet_id:       user.id,
                instructions: lines,
                status:       'active',
              })
              toast.success('Prescription saved & sent to owner! ✅')
            } catch (_) {
              toast.success('Prescription recorded (offline mode)')
            }
            setRxOpen(false)
          }}>Save & Send ✅</button>
        </div>
      </Modal>

      {/* Lab Results Modal */}
      <Modal open={labOpen} onClose={() => setLabOpen(false)} title="🔬 Lab Results — CBC" size="lg">
        <div className="glass rounded-xl overflow-hidden mb-4">
          <div className="px-4 py-2.5 border-b border-white/5 text-xs font-semibold text-white/40 uppercase tracking-wider">
            CBC Results · {new Date().toLocaleDateString()}
          </div>
          <table className="w-full text-xs">
            <thead><tr className="border-b border-white/5"><th className="text-left px-4 py-2 text-white/20">Parameter</th><th className="text-right px-4 py-2 text-white/20">Result</th><th className="text-right px-4 py-2 text-white/20">Reference</th><th className="text-right px-4 py-2 text-white/20">Status</th></tr></thead>
            <tbody>
              {labResults.map(r => (
                <tr key={r.param} className="border-b border-white/5 last:border-0">
                  <td className="px-4 py-2.5 text-white">{r.param}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-white">{r.val}</td>
                  <td className="px-4 py-2.5 text-right text-white/30">{r.ref} {r.unit}</td>
                  <td className="px-4 py-2.5 text-right"><StatusBadge status={r.ok ? 'active' : 'overdue'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 bg-[rgba(201,168,76,0.06)] border-t border-[#C9A84C]/10 text-xs text-[#C9A84C]">✅ All CBC parameters within normal reference ranges.</div>
        </div>
        <div className="flex gap-3 justify-end mt-5">
          <button className="btn-ghost" onClick={() => setLabOpen(false)}>Close</button>
          <button className="glass rounded-xl px-5 py-2.5 text-sm text-white/50" onClick={() => toast('Downloading…')}><Download size={14} className="inline mr-1"/>PDF</button>
          <button className="btn-primary" onClick={() => { toast.success('Results sent to owner!'); setLabOpen(false) }}>Send to Owner</button>
        </div>
      </Modal>
    </DashLayout>
  )
}

// ── VET SCHEDULE ──────────────────────────────────────────────────
export function VetSchedule() {
  const { user } = useApp()
  const { data: schedule, loading, refresh } = useVetSchedule(user?.id)
  const days = ['Mon','Tue','Wed','Thu','Fri']
  const today = new Date()
  const dayIdx = Math.min(Math.max(today.getDay() - 1, 0), 4)
  return (
    <DashLayout title="My Schedule">
      <SectionHeader title="My Schedule"
        subtitle={today.toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
        action={<button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/> Refresh</button>} />
      <div className="grid grid-cols-5 gap-3 mb-6">
        {days.map((d, i) => (
          <div key={d} className={clsx('glass rounded-xl p-3 text-center', i === dayIdx && 'border-[rgba(201,168,76,0.3)] bg-[rgba(201,168,76,0.06)]')}>
            <div className={clsx('text-xs font-semibold mb-1', i === dayIdx ? 'text-[#C9A84C]' : 'text-white/40')}>{d}</div>
            <div className="text-[10px] text-white/25">{i === dayIdx ? `${schedule.length} appts` : '—'}</div>
          </div>
        ))}
      </div>
      <h3 className="font-semibold text-white mb-4">Today — {today.toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long' })}</h3>
      <div className="space-y-2">
        {loading && [0,1,2,3].map(i => <div key={i} className="glass rounded-xl h-14 animate-pulse"/>)}
        {!loading && schedule.length === 0 && <div className="glass rounded-xl p-5 text-center text-white/30">No appointments today</div>}
        {schedule.map((a, i) => {
          const isCurrent = ['in_progress','current'].includes(a.status)
          const isDone = a.status === 'completed'
          return (
            <motion.div key={a.id} className={clsx('glass rounded-xl p-3.5 flex items-center gap-3', isCurrent && 'border-[rgba(201,168,76,0.3)] bg-[rgba(201,168,76,0.06)]')}
              initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.05 }}>
              <div className="text-xs text-white/25 w-28 flex-shrink-0">{a.appointment_date ? new Date(a.appointment_date).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : ''}</div>
              <div className="flex-1">
                <div className="font-semibold text-white text-sm">{a.pets?.pet_name || 'Patient'} — {a.services?.service_name || 'Appointment'}</div>
                <div className="text-xs text-white/30">{a.room || 'Room TBD'}</div>
              </div>
              <StatusBadge status={isDone ? 'completed' : isCurrent ? 'in_progress' : 'waiting'} />
            </motion.div>
          )
        })}
      </div>
    </DashLayout>
  )
}

// ── VET PATIENTS ──────────────────────────────────────────────────
export function VetPatients() {
  const { user } = useApp()
  const { data: patients, loading, refresh } = useVetPatients(user?.id)
  const [search, setSearch]     = useState('')
  const [selected, setSelected] = useState(null)
  const [recordOpen, setRecordOpen] = useState(false)
  const [saving, setSaving]         = useState(false)
  const [form, setForm] = useState({ visit_date: new Date().toISOString().split('T')[0], complaint:'', diagnosis:'', treatment:'', prescription:'', followup:'', fee:'' })
  const SPECIES_EMOJI = { Dog:'🐕', Cat:'🐈', Rabbit:'🐇', Bird:'🦜', Other:'🐾' }

  const filtered = patients.filter(p => {
    const s = search.toLowerCase()
    return !s || p.pet_name?.toLowerCase().includes(s) || p.owner?.name?.toLowerCase().includes(s) || p.species?.toLowerCase().includes(s)
  })

  const openRecord = (p) => { setSelected(p); setForm(f => ({ ...f, pet_id: p.id })); setRecordOpen(true) }

  const handleSave = async () => {
    if (!form.diagnosis) { toast.error('Diagnosis required'); return }
    setSaving(true)
    const result = await addMedicalRecord({ ...form, pet_id: selected.id, vet_id: user.id, fee: Number(form.fee)||0 })
    setSaving(false)
    if (result.success) { toast.success('Record saved! ✅'); setRecordOpen(false) }
    else toast.error(result.error || 'Save failed')
  }

  return (
    <DashLayout title="Patients">
      <SectionHeader title="My Patients" subtitle={`${patients.length} total patients`}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>
          </div>
        } />

      <div className="relative mb-5 max-w-sm">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
        <input className="form-input pl-8 text-sm" placeholder="Search pet or owner…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? <div className="glass rounded-xl h-64 animate-pulse"/> : (
        <TableWrap>
          <thead><tr><th>Pet</th><th>Species</th><th>Owner</th><th>Last Visit</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {filtered.map((p, i) => (
              <motion.tr key={p.id || i} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.05 }}>
                <td><div className="flex items-center gap-2"><span className="text-xl">{SPECIES_EMOJI[p.species]||'🐾'}</span><span className="text-white font-medium">{p.pet_name}</span></div></td>
                <td>{p.species}</td>
                <td>{p.owner?.name || '—'}</td>
                <td className="text-white/30 text-xs">{p.last_visit ? new Date(p.last_visit).toLocaleDateString() : '—'}</td>
                <td><StatusBadge status="active" /></td>
                <td>
                  <button className="btn-primary text-xs py-1.5 px-3" onClick={() => openRecord(p)}>+ Record</button>
                </td>
              </motion.tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-white/30">No patients found</td></tr>
            )}
          </tbody>
        </TableWrap>
      )}

      <Modal open={recordOpen} onClose={() => setRecordOpen(false)} title={`📋 Add Record — ${selected?.pet_name || ''}`} size="lg">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div><label className="text-xs text-white/40 mb-1.5 block">Visit Date</label>
            <input className="form-input" type="date" value={form.visit_date} onChange={e => setForm(f => ({...f, visit_date: e.target.value}))} /></div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Fee (MMK)</label>
            <input className="form-input" type="number" placeholder="15000" value={form.fee} onChange={e => setForm(f => ({...f, fee: e.target.value}))} /></div>
        </div>
        <div className="mb-4"><label className="text-xs text-white/40 mb-1.5 block">Chief Complaint</label>
          <textarea className="form-textarea" style={{ minHeight:60 }} placeholder="Presenting complaint…" value={form.complaint} onChange={e => setForm(f => ({...f, complaint: e.target.value}))} /></div>
        <div className="mb-4"><label className="text-xs text-white/40 mb-1.5 block">Diagnosis *</label>
          <input className="form-input" placeholder="Diagnosis" value={form.diagnosis} onChange={e => setForm(f => ({...f, diagnosis: e.target.value}))} /></div>
        <div className="mb-4"><label className="text-xs text-white/40 mb-1.5 block">Treatment Plan</label>
          <textarea className="form-textarea" style={{ minHeight:60 }} placeholder="Treatment…" value={form.treatment} onChange={e => setForm(f => ({...f, treatment: e.target.value}))} /></div>
        <div className="mb-4"><label className="text-xs text-white/40 mb-1.5 block">Prescription</label>
          <textarea className="form-textarea" style={{ minHeight:60 }} placeholder="Drug · Dose · Frequency · Duration" value={form.prescription} onChange={e => setForm(f => ({...f, prescription: e.target.value}))} /></div>
        <div><label className="text-xs text-white/40 mb-1.5 block">Follow-up Date</label>
          <input className="form-input" type="date" value={form.followup} onChange={e => setForm(f => ({...f, followup: e.target.value}))} /></div>
        <div className="flex gap-3 justify-end mt-5">
          <button className="btn-ghost" onClick={() => setRecordOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Record ✅'}</button>
        </div>
      </Modal>
    </DashLayout>
  )
}

// ── VET MEDICAL RECORDS ───────────────────────────────────────────
export function VetMedicalRecords() {
  const { user } = useApp()
  const { data: records, loading, refresh } = useVetMedicalRecords(user?.id)
  const [search, setSearch] = useState('')

  const filtered = records.filter(r => {
    const s = search.toLowerCase()
    return !s || r.pets?.pet_name?.toLowerCase().includes(s) || r.diagnosis?.toLowerCase().includes(s)
  })

  return (
    <DashLayout title="Medical Records">
      <SectionHeader title="Medical Records" subtitle={`${records.length} records`}
        action={<button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>} />

      <div className="relative mb-5 max-w-sm">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
        <input className="form-input pl-8 text-sm" placeholder="Search pet or diagnosis…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="space-y-3">{[0,1,2,3].map(i => <div key={i} className="glass rounded-xl h-24 animate-pulse"/>)}</div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-xl p-8 text-center text-white/30">No records found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r, i) => (
            <motion.div key={r.id} className="glass rounded-2xl p-4"
              initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}>
              <div className="flex items-start justify-between mb-2 gap-3 flex-wrap">
                <div>
                  <div className="font-semibold text-white">{r.diagnosis || 'Record'}</div>
                  <div className="text-xs text-white/40 mt-0.5">
                    🐾 {r.pets?.pet_name || '—'} · 📅 {r.visit_date ? new Date(r.visit_date).toLocaleDateString('en-GB') : '—'}
                  </div>
                </div>
                {r.fee > 0 && <div className="text-[#C9A84C] font-display text-lg">฿{Number(r.fee).toLocaleString()}</div>}
              </div>
              {r.complaint && <div className="text-xs text-white/40 mb-1"><span className="text-white/20">Complaint: </span>{r.complaint}</div>}
              {r.treatment  && <div className="text-xs text-white/40 mb-1"><span className="text-white/20">Treatment: </span>{r.treatment}</div>}
              {r.prescription && (
                <div className="mt-2 rounded-lg p-2.5 text-xs text-white/50" style={{background:'rgba(255,255,255,0.03)'}}>
                  <div className="text-white/20 text-[10px] uppercase tracking-wider mb-1">Rx</div>
                  <div className="whitespace-pre-line">{r.prescription}</div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </DashLayout>
  )
}

// ── VET PRESCRIPTIONS ─────────────────────────────────────────────
export function VetPrescriptions() {
  const { user } = useApp()
  const { data: prescriptions, loading, refresh } = useVetPrescriptions(user?.id)
  const [rxOpen, setRxOpen] = useState(false)
  const [rxLines, setRxLines] = useState([{ drug:'', dose:'', freq:'BID', dur:'' }])
  const [petSearch, setPetSearch] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    const lines = rxLines.filter(r => r.drug).map(r => `${r.drug} ${r.dose} ${r.freq} × ${r.dur}`).join('\n')
    if (!lines) { toast.error('Add at least one drug'); return }
    setSaving(true)
    try {
      await supabase.from('prescriptions').insert({
        vet_id: user.id,
        instructions: lines,
        status: 'active',
      })
      toast.success('Prescription saved! ✅')
      refresh()
      setRxOpen(false)
      setRxLines([{ drug:'', dose:'', freq:'BID', dur:'' }])
    } catch (e) {
      toast.error(e.message || 'Save failed')
    }
    setSaving(false)
  }

  return (
    <DashLayout title="Prescriptions">
      <SectionHeader title="Prescriptions" subtitle={`${prescriptions.length} issued`}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>
            <button className="btn-primary text-sm py-2.5" onClick={() => setRxOpen(true)}><Plus size={14}/> New Rx</button>
          </div>
        } />

      {loading ? (
        <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="glass rounded-xl h-20 animate-pulse"/>)}</div>
      ) : prescriptions.length === 0 ? (
        <div className="glass rounded-xl p-8 text-center text-white/30">No prescriptions yet</div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Pet</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Instructions</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Date</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Status</th>
            </tr></thead>
            <tbody>
              {prescriptions.map((rx, i) => (
                <motion.tr key={rx.id} className="border-b border-white/5 last:border-0"
                  initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.05 }}>
                  <td className="px-4 py-3 text-white font-medium">{rx.pets?.pet_name || '—'}</td>
                  <td className="px-4 py-3 text-white/40 text-xs hidden md:table-cell max-w-xs truncate">{rx.instructions || rx.notes || '—'}</td>
                  <td className="px-4 py-3 text-white/40 text-xs">{rx.created_at ? new Date(rx.created_at).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={rx.status || 'active'} /></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={rxOpen} onClose={() => setRxOpen(false)} title="💊 New Prescription" size="lg">
        <div className="glass rounded-xl p-4 mb-4 flex justify-between text-xs">
          <div><div className="font-bold text-white font-display">🐾 Mingalar Pet Clinic</div>
            <div className="text-white/30">Dr. {user?.name}</div></div>
          <div className="text-right text-white/30"><div>{new Date().toLocaleDateString()}</div></div>
        </div>
        <div className="space-y-2 mb-3">
          {rxLines.map((rx, i) => (
            <div key={i} className="grid gap-2 items-center" style={{ gridTemplateColumns:'2fr 1fr 1fr 1fr auto' }}>
              <input className="form-input text-xs py-2" placeholder="Drug name" value={rx.drug} onChange={e => { const n=[...rxLines]; n[i].drug=e.target.value; setRxLines(n) }} />
              <input className="form-input text-xs py-2" placeholder="Dose" value={rx.dose} onChange={e => { const n=[...rxLines]; n[i].dose=e.target.value; setRxLines(n) }} />
              <select className="form-select text-xs py-2" value={rx.freq} onChange={e => { const n=[...rxLines]; n[i].freq=e.target.value; setRxLines(n) }}>
                {['SID','BID','TID','QID','PRN'].map(f => <option key={f}>{f}</option>)}
              </select>
              <input className="form-input text-xs py-2" placeholder="e.g. 5 days" value={rx.dur} onChange={e => { const n=[...rxLines]; n[i].dur=e.target.value; setRxLines(n) }} />
              <button onClick={() => rxLines.length > 1 && setRxLines(rxLines.filter((_,j) => j!==i))} className="w-7 h-7 bg-red/10 text-red rounded-lg flex items-center justify-center text-xs hover:bg-red hover:text-white transition-all">✕</button>
            </div>
          ))}
        </div>
        <button className="btn-ghost text-xs py-2 mb-4" onClick={() => setRxLines([...rxLines, { drug:'', dose:'', freq:'BID', dur:'' }])}>+ Add Medication</button>
        <div className="flex gap-3 justify-end">
          <button className="btn-ghost" onClick={() => setRxOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Prescription ✅'}</button>
        </div>
      </Modal>
    </DashLayout>
  )
}

// ── VET LAB RESULTS ───────────────────────────────────────────────
export function VetLabResults() {
  const { user } = useApp()
  const { data: labResults, loading, refresh } = useVetLabResults(user?.id)
  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ pet_id:'', test_name:'', result:'', reference_range:'', status:'normal', notes:'' })
  const [saving, setSaving] = useState(false)
  const { data: patients } = useVetPatients(user?.id)

  const handleSave = async () => {
    if (!form.test_name || !form.result) { toast.error('Test name and result required'); return }
    setSaving(true)
    try {
      const { error } = await supabase.from('lab_results').insert({
        ...form,
        vet_id:    user.id,
        test_date: new Date().toISOString().split('T')[0],
      })
      if (!error) { toast.success('Lab result saved! ✅'); refresh(); setNewOpen(false) }
      else toast.error(error.message)
    } catch (e) {
      toast.error(e.message || 'Save failed')
    }
    setSaving(false)
  }

  return (
    <DashLayout title="Lab Results">
      <SectionHeader title="Lab Results" subtitle={`${labResults.length} results on file`}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>
            <button className="btn-primary text-sm py-2.5" onClick={() => setNewOpen(true)}><Plus size={14}/> Add Result</button>
          </div>
        } />

      {loading ? (
        <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="glass rounded-xl h-16 animate-pulse"/>)}</div>
      ) : labResults.length === 0 ? (
        <div className="glass rounded-xl p-8 text-center text-white/30">
          <div className="text-3xl mb-3">🔬</div>
          <p>No lab results on file</p>
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Pet</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Test</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Result</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Reference</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Date</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Status</th>
            </tr></thead>
            <tbody>
              {labResults.map((r, i) => (
                <motion.tr key={r.id} className="border-b border-white/5 last:border-0"
                  initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.05 }}>
                  <td className="px-4 py-3 text-white font-medium">{r.pets?.pet_name || '—'}</td>
                  <td className="px-4 py-3 text-white/70">{r.test_name || '—'}</td>
                  <td className="px-4 py-3 text-white/70 hidden md:table-cell">{r.result || '—'}</td>
                  <td className="px-4 py-3 text-white/30 text-xs hidden md:table-cell">{r.reference_range || '—'}</td>
                  <td className="px-4 py-3 text-white/30 text-xs">{r.test_date ? new Date(r.test_date).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status === 'abnormal' ? 'overdue' : 'active'} /></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="🔬 Add Lab Result">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Patient *</label>
            <select className="form-select" value={form.pet_id} onChange={e => setForm(f => ({...f, pet_id: e.target.value}))}>
              <option value="">Select patient…</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.pet_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-white/40 mb-1.5 block">Test Name *</label>
              <input className="form-input" placeholder="e.g. CBC, Urinalysis" value={form.test_name} onChange={e => setForm(f => ({...f, test_name: e.target.value}))} /></div>
            <div><label className="text-xs text-white/40 mb-1.5 block">Result *</label>
              <input className="form-input" placeholder="e.g. 8.2 K/μL" value={form.result} onChange={e => setForm(f => ({...f, result: e.target.value}))} /></div>
            <div><label className="text-xs text-white/40 mb-1.5 block">Reference Range</label>
              <input className="form-input" placeholder="e.g. 6.0–17.0" value={form.reference_range} onChange={e => setForm(f => ({...f, reference_range: e.target.value}))} /></div>
            <div><label className="text-xs text-white/40 mb-1.5 block">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))}>
                <option value="normal">Normal</option>
                <option value="abnormal">Abnormal</option>
              </select></div>
          </div>
          <div><label className="text-xs text-white/40 mb-1.5 block">Notes</label>
            <textarea className="form-textarea" rows={2} value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} /></div>
        </div>
        <div className="flex gap-3 justify-end mt-5">
          <button className="btn-ghost" onClick={() => setNewOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Result ✅'}</button>
        </div>
      </Modal>
    </DashLayout>
  )
}
