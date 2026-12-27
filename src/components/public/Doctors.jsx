import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useVets } from '../../lib/useVets'
import { availability } from '../../lib/availability'
import DoctorPhoto from './DoctorPhoto'

export default function Doctors({ row }) {
  const track = useRef(null)
  const slide = dir => track.current.scrollBy({ left: dir * 340, behavior: 'smooth' })
  const { vets, loading } = useVets()
  if (!loading && !vets.length) return <p className="text-center py-8" style={{ color: 'var(--text-muted)' }}>Doctor profiles are coming soon.</p>
  return (
    <div className="max-w-6xl mx-auto">
      <div ref={track} tabIndex={row ? 0 : undefined} aria-label="Doctors" className={row ? 'doctor-row' : 'flex flex-wrap justify-center gap-5 px-4'}>
      {loading && [1, 2, 3].map(i => <div key={i} className="card h-96 w-full max-w-sm sm:w-80 flex-shrink-0 animate-pulse" />)}
      {vets.map((v, i) => {
        const a = availability(v)
        return (
          <article key={v.id} className="card lift fade-up flex flex-col overflow-hidden w-full max-w-sm sm:w-80 flex-shrink-0 snap-center" style={{ padding: 0, animationDelay: `${i * 60}ms` }}>
            <DoctorPhoto doctor={v} className="aspect-[4/3]" />
            <div className="p-5 flex flex-col flex-1">
              <p className="text-xs font-semibold mb-2" style={{ color: a.today ? '#1f9d63' : 'var(--text-muted)' }}>● {a.label}</p>
              <h3 className="font-display text-xl">{v.name}</h3>
              <p className="text-sm mb-2" style={{ color: 'var(--gold)' }}>{v.specialty || 'Veterinarian'}</p>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>{[v.education, v.experience, v.work_days].filter(Boolean).join(' · ')}</p>
              {a.open
                ? <Link to={`/booking?vet=${v.id}`} className="btn-primary mt-auto">Book a visit</Link>
                : <Link to="/contact" className="btn-ghost mt-auto">Contact the clinic</Link>}
            </div>
          </article>
        )
      })}
    </div>
      {row && vets.length > 1 && (
        <div className="flex items-center justify-center gap-3 mt-3">
          <button type="button" className="theme-btn" aria-label="Previous doctor" onClick={() => slide(-1)}><ChevronLeft size={18} /></button>
          <span className="text-xs sm:hidden" style={{ color: 'var(--text-muted)' }}>Swipe to see more</span>
          <button type="button" className="theme-btn" aria-label="Next doctor" onClick={() => slide(1)}><ChevronRight size={18} /></button>
        </div>
      )}
    </div>
  )
}
