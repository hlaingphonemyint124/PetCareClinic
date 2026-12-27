import { useState } from 'react'
import toast from 'react-hot-toast'
import Navbar from '../../components/layout/Navbar'
import { Footer } from '../../components/public/page-sections'
import { supabase } from '../../lib/supabase'

const EMPTY = { name: '', email: '', subject: 'General enquiry', message: '' }
const INFO = [
  ['Address', 'No. 45, Pyay Road, Kamayut Township, Yangon'],
  ['Phone', 'General 09-111-22222 · Emergency 09-111-99999'],
  ['Email', 'info@mingalarpetclinic.com'],
  ['Hours', 'Mon–Fri 8:00–20:00 · Sat–Sun 9:00–18:00'],
]

export function ContactPage() {
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const field = key => ({ value: form[key], required: true, onChange: e => setForm({ ...form, [key]: e.target.value }) })
  const send = async e => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('contact_messages').insert(form)
    setBusy(false)
    if (error) return toast.error('Your message was not sent. Please call us instead.')
    setForm(EMPTY)
    toast.success('Message sent. We will reply by email.')
  }
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 pt-28 pb-20">
        <h1 className="font-display text-4xl sm:text-5xl text-center mb-10">Contact us</h1>
        <div className="grid gap-5 md:grid-cols-5">
          <form onSubmit={send} className="card md:col-span-3 space-y-3 fade-up">
            <input className="form-input" aria-label="Your name" placeholder="Your name" maxLength={100} {...field('name')} />
            <input className="form-input" type="email" aria-label="Email" placeholder="Email" maxLength={150} {...field('email')} />
            <select className="form-select" aria-label="Subject" {...field('subject')}>
              {['General enquiry', 'Appointment', 'Billing', 'Feedback'].map(s => <option key={s}>{s}</option>)}
            </select>
            <textarea className="form-textarea" rows={5} aria-label="Message" placeholder="How can we help?" maxLength={2000} {...field('message')} />
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
          </form>
          <div className="md:col-span-2 space-y-3">
            {INFO.map(([k, v]) => <div key={k} className="card fade-up"><h2 className="font-semibold text-sm">{k}</h2><p className="text-sm break-words" style={{ color: 'var(--text-muted)' }}>{v}</p></div>)}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
