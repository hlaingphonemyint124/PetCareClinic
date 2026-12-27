import { Link } from 'react-router-dom'
import { useVets } from '../../lib/useVets'

export default function Doctors() {
  const { vets, loading } = useVets()
  if (!loading && !vets.length) return <p className="text-center py-8" style={{ color: 'var(--text-muted)' }}>Doctor profiles are coming soon.</p>
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto px-4">
      {loading && [1, 2, 3].map(i => <div key={i} className="card h-80 animate-pulse" />)}
      {vets.map((v, i) => (
        <article key={v.id} className="card lift fade-up flex flex-col overflow-hidden" style={{ padding: 0, animationDelay: `${i * 60}ms` }}>
          <img src={v.avatar_url || '/cover-fallback.svg'} alt={v.name} loading="lazy" className="w-full aspect-[4/3] object-cover object-top" />
          <div className="p-5 flex flex-col flex-1">
            <h3 className="font-display text-xl">{v.name}</h3>
            <p className="text-sm mb-2" style={{ color: 'var(--gold)' }}>{v.specialty || 'Veterinarian'}</p>
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>{[v.education, v.experience, v.work_days && `Available ${v.work_days}`].filter(Boolean).join(' · ')}</p>
            <Link to={`/booking?vet=${v.id}`} className="btn-primary mt-auto">Book a visit</Link>
          </div>
        </article>
      ))}
    </div>
  )
}
