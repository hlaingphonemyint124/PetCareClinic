import { ThemeToggle } from '../ui/ThemeToggle'
import { Link } from 'react-router-dom'
import { LOGO_URI } from '../../lib/logoData'

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'var(--bg-1)' }}>
      <ThemeToggle className="absolute top-4 right-4" />
      <Link to="/" className="flex items-center gap-3 mb-6">
        <img src={LOGO_URI} alt="" className="w-12 h-12 object-contain" />
        <span className="font-display text-2xl" style={{ color: 'var(--gold)' }}>Mingalar Pet Clinic</span>
      </Link>
      <main className="card w-full max-w-md" style={{ padding: 32 }}>
        <h1 className="font-display text-3xl mb-1">{title}</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
        {children}
      </main>
      <p className="text-xs mt-6 text-center" style={{ color: 'var(--text-muted)' }}>
        Pet emergency? Call <a className="underline" href="tel:0911199999">09-111-99999</a>, open 24/7
      </p>
    </div>
  )
}
