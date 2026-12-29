import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GoldParticles } from '../../components/ui/Particles'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { LogIn, UserPlus, ArrowRight, Lock, Calendar, Star, Shield, Clock } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { useApp } from '../../lib/AppContext'
import toast from 'react-hot-toast'

const STEPS = ['Select Vet', 'Choose Service', 'Pick Date & Time', 'Confirm']
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useServices } from '../../lib/useServices'
import { useVets } from '../../lib/useVets'

const TIMES = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// Clinic time is Yangon (UTC+6:30), whatever the visitor's device says
const clinicDay = d => new Date(d.getTime() + 6.5 * 3600e3).toISOString().slice(0, 10)
const at = (day, time) => new Date(`${day}T${time}:00+06:30`)

function AuthGate() {
  const location = useLocation()
  // Pass current path so after login they come straight back here
  const redirect = `?redirect=${encodeURIComponent(location.pathname)}`

  return (
    <div className="min-h-screen noise-overlay relative overflow-hidden" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <div className="pt-28 pb-24 px-4 md:px-6 flex items-center justify-center min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="w-full max-w-md"
        >
          {/* Lock icon */}
          <div className="flex justify-center mb-8">
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 20 }}
              className="w-20 h-20 rounded-3xl flex items-center justify-center relative"
              style={{
                background: 'rgba(201,168,76,0.1)',
                border: '1px solid rgba(201,168,76,0.3)',
                boxShadow: '0 0 40px rgba(201,168,76,0.12)',
              }}
            >
              <Lock size={32} style={{ color: '#C9A84C' }} />
              {/* Pulse ring */}
              <div
                className="absolute inset-0 rounded-3xl animate-ping"
                style={{ background: 'rgba(201,168,76,0.08)', animationDuration: '2s' }}
              />
            </motion.div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="font-display text-[var(--text-primary)] text-3xl font-semibold mb-2">
              Sign In to Book
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              You need an account to book an appointment. It's free and takes under a minute.
            </p>
          </div>

          {/* Benefits list */}
          <div
            className="rounded-2xl p-5 mb-6 space-y-3"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid rgba(201,168,76,0.1)',
            }}
          >
            {[
              { icon: <Calendar size={14} />, text: 'Book & manage appointments anytime' },
              { icon: <Star size={14} />, text: 'Access your pet\'s full medical history' },
              { icon: <Shield size={14} />, text: 'Download vaccination certificates instantly' },
              { icon: <Clock size={14} />, text: 'Receive automated vaccination reminders' },
            ].map(({ icon, text }, i) => (
              <motion.div
                key={text}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.07 }}
                className="flex items-center gap-3"
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(201,168,76,0.12)', color: '#C9A84C' }}
                >
                  {icon}
                </div>
                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>{text}</span>
              </motion.div>
            ))}
          </div>

          {/* CTA buttons */}
          <div className="space-y-3">
            <Link
              to={`/login${redirect}`}
              className="flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl text-sm font-semibold transition-all duration-200"
              style={{
                background: 'linear-gradient(135deg, #C9A84C, #e8c870)',
                color: '#0B1628',
                boxShadow: '0 4px 24px rgba(201,168,76,0.35)',
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <LogIn size={16} />
              Sign In to Continue
            </Link>

            <Link
              to={`/register${redirect}`}
              className="flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl text-sm font-semibold transition-all duration-200"
              style={{
                background: 'var(--bg-hover)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(201,168,76,0.3)'; e.currentTarget.style.color = '#C9A84C' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-subtle)'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              <UserPlus size={16} />
              Create a Free Account
            </Link>
          </div>

          {/* Back link */}
          <p className="text-center mt-6 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Link to="/" className="hover:text-[#C9A84C] transition-colors">← Back to homepage</Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  BOOKING PAGE
// ─────────────────────────────────────────────────────────────
export function BookingPage() {
  const { user } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { services } = useServices()
  const { vets: team, loading } = useVets()
  const vets = team.filter(v => v.is_available !== false)
  const [pets, setPets] = useState(null)
  const [form, setForm] = useState({ service: params.get('service') || '', vet: params.get('vet') || '', day: '', time: '', pet: '', note: '' })
  const [taken, setTaken] = useState([])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const set = patch => setForm(f => ({ ...f, ...patch }))
  const service = services.find(s => String(s.id) === String(form.service))
  const vet = vets.find(v => v.id === form.vet)

  useEffect(() => {
    if (user) supabase.from('pets').select('id,name:pet_name').eq('owner_id', user.id).then(({ data }) => setPets(data || []))
  }, [user])
  const loadTaken = useCallback(async () => {
    if (!form.vet || !form.day) return setTaken([])
    const { data } = await supabase.rpc('booked_slots', { p_vet: form.vet, p_day: form.day })
    setTaken((data || []).map(t => new Date(t).getTime()))
  }, [form.vet, form.day])
  useEffect(() => { loadTaken() }, [loadTaken])

  const days = Array.from({ length: 21 }, (_, i) => clinicDay(new Date(Date.now() + i * 864e5)))
    .filter(d => !vet?.work_days || vet.work_days.includes(DAYS[new Date(d + 'T12:00:00Z').getUTCDay()]))
    .slice(0, 14)
  const free = t => at(form.day, t) > new Date() && !taken.includes(at(form.day, t).getTime())
  const ready = service && vet && form.day && form.time && form.pet

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('appointments').insert({
      pet_id: Number(form.pet), vet_id: vet.id, service_id: service.id, service_name: service.name,
      appointment_date: at(form.day, form.time).toISOString(), duration_minutes: parseInt(service.duration) || 30,
      status: 'pending', notes: form.note.trim() || null, created_by: user.id,
    })
    setBusy(false)
    if (error) {
      loadTaken(); set({ time: '' })
      return toast.error(error.code === '23505' ? 'That time was just taken. Please pick another.' : 'Booking was not saved: ' + error.message)
    }
    setDone([['Service', service.name], ['Doctor', vet.name], ['Date', form.day], ['Time', `${form.time} (Yangon)`], ['Fee', `฿${service.price.toLocaleString()}`]])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!user) return <AuthGate />
  if (done) return (
    <div className="min-h-screen" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <main className="max-w-md mx-auto px-4 pt-32 pb-20 text-center">
        <svg viewBox="0 0 52 52" className="success-tick" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
        <h1 className="font-display text-3xl mb-2">Request sent</h1>
        <p className="mb-6 text-sm">It is pending until the clinic confirms it.</p>
        <dl className="card text-left text-sm space-y-2 mb-6">
          {done.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="opacity-60">{k}</dt><dd className="text-right">{v}</dd></div>)}
        </dl>
        <button className="btn-primary w-full" onClick={() => navigate('/dashboard/owner/appointments')}>View my appointments</button>
      </main>
    </div>
  )
  const chip = on => `${on ? 'btn-primary' : 'btn-ghost'} disabled:opacity-30`
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 pt-28 pb-20">
        <button type="button" className="btn-ghost mb-4" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/dashboard/owner'))}>← Back</button>
        <h1 className="font-display text-4xl text-center mb-8">Book an appointment</h1>
        <progress className="steps" aria-label="Booking progress" max="4" value={[service, vet, form.time, form.pet].filter(Boolean).length} />
        <form onSubmit={submit} className="space-y-4">
          <section className="card space-y-3 fade-up">
            <label className="block text-sm font-semibold">1. Service
              <select className="form-select mt-2" value={form.service} onChange={e => set({ service: e.target.value })}>
                <option value="">Choose a service</option>
                {services.map(s => <option key={s.id} value={s.id}>{s.name} · ฿{s.price.toLocaleString()} · {s.duration}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">2. Doctor
              <select className="form-select mt-2" value={form.vet} onChange={e => set({ vet: e.target.value, day: '', time: '' })}>
                <option value="">{loading ? 'Loading…' : vets.length ? 'Choose a doctor' : 'No doctors available yet'}</option>
                {vets.map(v => <option key={v.id} value={v.id}>{v.name}{v.specialty ? ` · ${v.specialty}` : ''}</option>)}
              </select>
            </label>
          </section>
          <section className="card space-y-3 fade-up">
            <h2 className="text-sm font-semibold">3. Date and time (Yangon time)</h2>
            {!vet ? <p className="text-sm">Choose a doctor to see open times.</p> : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {days.map(d => (
                  <button type="button" key={d} className={`${chip(form.day === d)} flex-shrink-0 whitespace-nowrap`} onClick={() => set({ day: d, time: '' })}>
                    {new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}
                  </button>
                ))}
              </div>
            )}
            {form.day && (
              <div className="grid grid-cols-4 gap-2">
                {TIMES.map(t => <button type="button" key={t} disabled={!free(t)} className={chip(form.time === t)} onClick={() => set({ time: t })}>{t}</button>)}
              </div>
            )}
          </section>
          <section className="card space-y-3 fade-up">
            <label className="block text-sm font-semibold">4. Pet
              <select className="form-select mt-2" value={form.pet} onChange={e => set({ pet: e.target.value })}>
                <option value="">{pets ? 'Choose your pet' : 'Loading…'}</option>
                {pets?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            {pets && !pets.length && <p className="text-sm">No pets yet. <Link className="underline" to="/dashboard/owner/pets">Add your pet first</Link>.</p>}
            <textarea className="form-textarea" rows={3} maxLength={500} placeholder="Anything we should know? (optional)" value={form.note} onChange={e => set({ note: e.target.value })} />
          </section>
          {ready && <p className="card fade-up text-sm">{service.name} with {vet.name}, {form.day} at {form.time}. Fee ฿{service.price.toLocaleString()}.</p>}
          <button className="btn-primary w-full" disabled={!ready || busy}>{busy ? 'Sending…' : 'Request appointment'}</button>
        </form>
      </main>
    </div>
  )
}
