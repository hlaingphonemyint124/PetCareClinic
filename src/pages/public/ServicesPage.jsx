import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Clock, Search, X } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { Footer } from '../../components/public/page-sections'
import { useServices } from '../../lib/useServices'

const SORTS = {
  featured: ['Recommended', () => 0],
  low: ['Price: low to high', (a, b) => a.price - b.price],
  high: ['Price: high to low', (a, b) => b.price - a.price],
  name: ['Name: A to Z', (a, b) => a.name.localeCompare(b.name)],
}
const muted = { color: 'var(--text-muted)' }
const gold = { color: 'var(--gold)' }
const baht = n => `฿${n.toLocaleString()}`

export function ServicesPage() {
  const { services, loading } = useServices()
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('featured')
  const [open, setOpen] = useState(null)
  const cats = ['all', ...new Set(services.map(s => s.category))]
  const term = q.trim().toLowerCase()
  const shown = services
    .filter(s => (cat === 'all' || s.category === cat) && `${s.name} ${s.desc || ''}`.toLowerCase().includes(term))
    .sort(SORTS[sort][1])

  useEffect(() => {
    if (!open) return
    const esc = e => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open])

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-20">
        <header className="text-center mb-8 sm:mb-10 fade-up">
          <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={gold}>What we offer</p>
          <h1 className="font-display text-4xl sm:text-5xl mb-3">Our <span style={gold}>services</span></h1>
          <p className="text-sm sm:text-base max-w-xl mx-auto" style={muted}>From routine checkups to surgery. Clear prices and visit times, so you can plan with confidence.</p>
        </header>

        <div className="card mb-6 space-y-3" style={{ padding: 12 }}>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={muted} />
              <input type="search" aria-label="Search services" placeholder="Search services" className="form-input" style={{ paddingLeft: 36 }}
                value={q} onChange={e => setQ(e.target.value)} />
            </div>
            <select aria-label="Sort services" className="form-select sm:!w-56" value={sort} onChange={e => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {cats.map(c => (
              <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c}
                className={`${cat === c ? 'btn-primary' : 'btn-ghost'} capitalize whitespace-nowrap flex-shrink-0`}>
                {c} <span className="opacity-60">{c === 'all' ? services.length : services.filter(s => s.category === c).length}</span>
              </button>
            ))}
          </div>
        </div>

        {!loading && <p className="text-xs mb-4" style={muted} role="status">{shown.length} {shown.length === 1 ? 'service' : 'services'}</p>}
        {!loading && !shown.length && (
          <div className="card text-center py-10">
            <p className="mb-4">No services match your search.</p>
            <button className="btn-ghost" onClick={() => { setQ(''); setCat('all') }}>Clear filters</button>
          </div>
        )}

        <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading && [1, 2, 3, 4, 5, 6].map(i => <div key={i} className="card h-72 animate-pulse" />)}
          {shown.map((s, i) => (
            <motion.article layout key={s.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.04 }} className="card flex flex-col overflow-hidden group" style={{ padding: 0 }}>
              <button type="button" onClick={() => setOpen(s)} aria-label={`View ${s.name}`} className="block overflow-hidden aspect-[16/10]">
                <img src={s.image} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </button>
              <div className="flex flex-col flex-1 p-4 sm:p-5">
                <p className="text-xs capitalize mb-1" style={gold}>{s.category}</p>
                <h2 className="font-semibold text-lg leading-snug mb-1">{s.name}</h2>
                <p className="text-sm line-clamp-2 mb-4" style={muted}>{s.desc}</p>
                <div className="flex items-end justify-between mt-auto mb-4">
                  <span className="font-display text-2xl" style={gold}>{baht(s.price)}</span>
                  <span className="text-xs flex items-center gap-1" style={muted}><Clock size={13} /> {s.duration}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="btn-ghost" onClick={() => setOpen(s)}>Details</button>
                  <Link to={`/booking?service=${s.id}`} className="btn-primary">Book</Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <section className="card mt-12 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left" style={{ padding: 24 }}>
          <div className="flex-1">
            <h2 className="font-display text-2xl mb-1">24/7 emergency care</h2>
            <p className="text-sm" style={muted}>If your pet needs urgent help, call us before you travel.</p>
          </div>
          <a href="tel:0911199999" className="btn-primary w-full sm:w-auto">Call 09-111-99999</a>
        </section>
      </main>
      <Footer />

      <AnimatePresence>
        {open && (
          <motion.div className="modal-backdrop !items-end sm:!items-center !p-0 sm:!p-4" onClick={() => setOpen(null)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div role="dialog" aria-modal="true" aria-label={open.name} className="modal-box !rounded-b-none sm:!rounded-b-2xl"
              onClick={e => e.stopPropagation()} initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }}>
              <div className="relative">
                <img src={open.image} alt="" className="w-full max-h-[45vh] object-cover" />
                <button type="button" autoFocus aria-label="Close" onClick={() => setOpen(null)} className="theme-btn absolute top-3 right-3" style={{ background: 'var(--glass-strong-bg)' }}><X size={18} /></button>
              </div>
              <div className="p-5 sm:p-6">
                <p className="text-xs capitalize mb-1" style={gold}>{open.category}</p>
                <h2 className="font-display text-2xl mb-2">{open.name}</h2>
                <p className="text-sm mb-4" style={muted}>{open.desc}</p>
                <p className="flex justify-between items-center mb-5">
                  <span className="font-display text-2xl" style={gold}>{baht(open.price)}</span>
                  <span className="text-sm" style={muted}>About {open.duration}</span>
                </p>
                <Link to={`/booking?service=${open.id}`} className="btn-primary w-full">Book appointment</Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
