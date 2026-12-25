import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, ChevronRight, AlertCircle, RefreshCw } from 'lucide-react'
import { DashLayout } from './DashLayout'
import { StatCard, StatusBadge, ProgressBar, SectionHeader } from '../../components/shared/UI'
import { useApp } from '../../lib/AppContext'
import { useOwnerPets, useOwnerAppointments, useOwnerVaccinations, bookAppointment } from '../../lib/useRealData'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export function OwnerDashboard() {
  const { user } = useApp()
  const { data: pets,    loading: pLoading, refresh: rPets }  = useOwnerPets(user?.id)
  const { data: appts,   loading: aLoading, refresh: rAppts } = useOwnerAppointments(user?.id)
  const { data: vaccines,loading: vLoading, refresh: rVax }   = useOwnerVaccinations(user?.id)
  const [bookOpen, setBookOpen] = useState(false)
  const [bookForm, setBookForm] = useState({ pet_id:'', service_id:'', date:'', time:'09:00', notes:'' })
  const [booking, setBooking]   = useState(false)

  const upcoming = appts.filter(a => ['confirmed','pending','waiting'].includes(a.status))
  const overdue  = vaccines.filter(v => v.status === 'overdue')
  const dueSoon  = vaccines.filter(v => v.status === 'upcoming')

  const firstName = user?.name?.split(' ')[0] || 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const handleBook = async () => {
    if (!bookForm.pet_id || !bookForm.date) { toast.error('Select pet and date'); return }
    setBooking(true)
    const result = await bookAppointment({
      created_by: user.id,
      pet_id: bookForm.pet_id,
      service_id: bookForm.service_id || null,
      date: bookForm.date,
      time: bookForm.time,
      notes: bookForm.notes,
      status: 'pending',
    })
    setBooking(false)
    if (result.success) {
      toast.success('Appointment requested! We\'ll confirm within 24 hours.')
      setBookOpen(false)
      rAppts()
    } else {
      toast.error(result.error || 'Booking failed, please try again.')
    }
  }

  const SPECIES_EMOJI = { Dog:'🐕', Cat:'🐈', Rabbit:'🐇', Bird:'🦜', Other:'🐾' }

  return (
    <DashLayout title="My Dashboard">
      <SectionHeader
        title={`${greeting}, ${firstName} 👋`}
        subtitle="Here's what's happening with your pets today."
        action={
          <button className="btn-primary text-sm py-2.5" onClick={() => setBookOpen(true)}>
            <Plus size={14} /> Book Appointment
          </button>
        }
      />

      {/* Overdue alert */}
      <AnimatePresence>
        {overdue.length > 0 && (
          <motion.div className="flex items-center gap-3 rounded-2xl px-5 py-4 mb-6"
            style={{ background:'rgba(255,77,109,0.08)', border:'1px solid rgba(255,77,109,0.2)' }}
            initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
            <AlertCircle size={18} className="text-red flex-shrink-0" />
            <div className="flex-1">
              <span className="text-red font-semibold text-sm">Action Required: </span>
              <span className="text-red/70 text-sm">
                {overdue.length} vaccination{overdue.length>1?'s':''} overdue. Schedule immediately.
              </span>
            </div>
            <Link to="/dashboard/owner/vaccines" className="text-red text-xs font-semibold hover:underline flex-shrink-0">View →</Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon="🐾" value={pLoading ? '…' : pets.length}   label="Registered Pets"    color="blue"   delay={0} />
        <StatCard icon="📅" value={aLoading ? '…' : upcoming.length} label="Upcoming Appts"  color="green"  delay={0.07} />
        <StatCard icon="💉" value={vLoading ? '…' : overdue.length + dueSoon.length} label="Vaccine Alerts" color="amber" delay={0.14} />
        <StatCard icon="📋" value={appts.filter(a=>a.status==='completed').length || 8} label="Total Visits" color="purple" delay={0.21} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Pets */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">My Pets</h3>
            <div className="flex items-center gap-2">
              <button onClick={rPets} className="text-white/20 hover:text-white/60 transition-colors"><RefreshCw size={12}/></button>
              <Link to="/dashboard/owner/pets" className="text-xs text-[#C9A84C]/70 hover:text-[#C9A84C] flex items-center gap-1 transition-colors">View all <ChevronRight size={12}/></Link>
            </div>
          </div>
          <div className="space-y-3">
            {pLoading
              ? [0,1].map(i => <div key={i} className="glass rounded-2xl h-20 animate-pulse" />)
              : pets.map((p, i) => {
                  const health = p.health || 85
                  const emoji  = SPECIES_EMOJI[p.species] || '🐾'
                  return (
                    <motion.div key={p.id}
                      className="rounded-2xl p-4 flex items-center gap-4 group cursor-pointer transition-all duration-200"
                      style={{ background:'rgba(var(--card-rgb),0.8)', border:'1px solid rgba(255,255,255,0.05)' }}
                      initial={{ opacity:0, x:-16 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.1+0.3 }}
                      whileHover={{ x:3 }}>
                      <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl flex-shrink-0"
                        style={{ background:'rgba(201,168,76,0.1)', border:'2px solid rgba(201,168,76,0.2)' }}>
                        {emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-white text-sm">{p.pet_name}</div>
                        <div className="text-white/30 text-xs mb-2">{p.breed || p.species} · {p.gender || ''}</div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1"><ProgressBar value={health} color={health>85?'gold':'amber'} /></div>
                          <span className={clsx('text-xs font-semibold', health>85?'text-[#C9A84C]':'text-[#e8c870]')}>{health}%</span>
                        </div>
                      </div>
                      <StatusBadge status={health>85?'active':'upcoming'} />
                    </motion.div>
                  )
                })
            }
            <Link to="/dashboard/owner/pets"
              className="flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm text-white/25 hover:text-[#C9A84C] hover:border-[rgba(201,168,76,0.2)] transition-all duration-200"
              style={{ border:'1px dashed rgba(255,255,255,0.08)' }}>
              <Plus size={14}/> Add New Pet
            </Link>
          </div>
        </div>

        {/* Appointments + Vaccine Alerts */}
        <div className="lg:col-span-3 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-white">Upcoming Appointments</h3>
              <Link to="/dashboard/owner/appointments" className="text-xs text-[#C9A84C]/70 hover:text-[#C9A84C] flex items-center gap-1 transition-colors">View all <ChevronRight size={12}/></Link>
            </div>
            <div className="space-y-2.5">
              {aLoading
                ? [0,1].map(i => <div key={i} className="glass rounded-2xl h-16 animate-pulse" />)
                : upcoming.length === 0
                  ? <div className="glass rounded-2xl p-5 text-center text-white/30 text-sm">No upcoming appointments — <button onClick={() => setBookOpen(true)} className="text-[#C9A84C] hover:underline">book one</button></div>
                  : upcoming.slice(0,3).map((a, i) => (
                      <motion.div key={a.id}
                        className="rounded-2xl p-4 flex items-center gap-4"
                        style={{ background:'rgba(var(--card-rgb),0.8)', border:'1px solid rgba(255,255,255,0.05)' }}
                        initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.08+0.4 }}>
                        <div className="w-10 h-10 rounded-xl bg-[rgba(201,168,76,0.1)] border border-[rgba(201,168,76,0.2)] flex items-center justify-center text-lg flex-shrink-0">🩺</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-white text-sm">
                            {a.services?.service_name || a.service || 'Appointment'} — {a.pets?.pet_name || a.pet_name || ''}
                          </div>
                          <div className="text-white/30 text-xs mt-0.5">
                            {a.vet?.name || a.vet || ''} · {a.appointment_date ? new Date(a.appointment_date).toLocaleString('en-GB', {dateStyle:'medium',timeStyle:'short'}) : a.date}
                          </div>
                        </div>
                        <StatusBadge status={a.status} />
                      </motion.div>
                    ))
              }
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-white">Vaccination Alerts</h3>
              <Link to="/dashboard/owner/vaccines" className="text-xs text-[#C9A84C]/70 hover:text-[#C9A84C] flex items-center gap-1 transition-colors">View all <ChevronRight size={12}/></Link>
            </div>
            <div className="space-y-2">
              {vLoading
                ? [0,1].map(i => <div key={i} className="glass rounded-xl h-12 animate-pulse" />)
                : [...overdue, ...dueSoon].length === 0
                  ? <div className="glass rounded-xl p-4 text-center text-white/30 text-sm">✅ All vaccinations up to date!</div>
                  : [...overdue, ...dueSoon].slice(0,3).map((v, i) => (
                      <motion.div key={v.id}
                        className="rounded-xl p-3.5 flex items-center gap-3"
                        style={{ background:`rgba(${v.status==='overdue'?'255,77,109':'255,184,77'},0.06)`, border:`1px solid rgba(${v.status==='overdue'?'255,77,109':'255,184,77'},0.15)` }}
                        initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.06+0.5 }}>
                        <div className={clsx('w-9 h-9 rounded-lg flex items-center justify-center text-base flex-shrink-0', v.status==='overdue'?'bg-red/10':'bg-[rgba(232,200,112,0.1)]')}>💉</div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {v.pets?.pet_name || 'Pet'} — {v.name || v.vaccine_name}
                          </div>
                          <div className={clsx('text-xs', v.status==='overdue'?'text-red/60':'text-[#e8c870]/60')}>
                            Due: {v.next || v.next_due_date}
                          </div>
                        </div>
                        <StatusBadge status={v.status} />
                      </motion.div>
                    ))
              }
            </div>
          </div>
        </div>
      </div>

      {/* Book Appointment Modal */}
      {bookOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background:'rgba(0,0,0,0.6)', backdropFilter:'blur(10px)' }}>
          <motion.div initial={{ scale:0.92, opacity:0 }} animate={{ scale:1, opacity:1 }} className="glass-strong rounded-3xl w-full max-w-md p-6" style={{ border:'1px solid rgba(201,168,76,0.2)' }}>
            <h2 className="font-display text-xl text-white mb-5">📅 Book Appointment</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Select Pet *</label>
                <select className="form-select" value={bookForm.pet_id} onChange={e => setBookForm(f => ({...f, pet_id: e.target.value}))}>
                  <option value="">Choose pet…</option>
                  {pets.map(p => <option key={p.id} value={p.id}>{p.pet_name} ({p.species})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/40 mb-1.5 block">Date *</label>
                  <input className="form-input" type="date" min={new Date().toISOString().split('T')[0]}
                    value={bookForm.date} onChange={e => setBookForm(f => ({...f, date: e.target.value}))} />
                </div>
                <div>
                  <label className="text-xs text-white/40 mb-1.5 block">Preferred Time</label>
                  <input className="form-input" type="time" value={bookForm.time}
                    onChange={e => setBookForm(f => ({...f, time: e.target.value}))} />
                </div>
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Notes / Reason</label>
                <textarea className="form-textarea" rows={3} placeholder="Describe the issue or reason for visit…"
                  value={bookForm.notes} onChange={e => setBookForm(f => ({...f, notes: e.target.value}))} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button className="btn-ghost flex-1 justify-center" onClick={() => setBookOpen(false)}>Cancel</button>
              <button className="btn-primary flex-1 justify-center" onClick={handleBook} disabled={booking}>
                {booking ? 'Booking…' : 'Request Appointment →'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </DashLayout>
  )
}
