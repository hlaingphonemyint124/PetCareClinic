import { ThemeToggle } from '../ui/ThemeToggle'
import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ChevronDown, Calendar } from 'lucide-react'
import { useApp } from '../../lib/AppContext'
import { MagneticButton } from '../ui/MagneticButton'
import { LOGO_URI } from '../../lib/logoData'
import clsx from 'clsx'

const NAV_LINKS = [
  { label: 'Home',     to: '/' },
  { label: 'About',    to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Doctors',  to: '/vets' },
  { label: 'Blog',     to: '/blog' },
  { label: 'Contact',  to: '/contact' },
]

// ── Scroll progress bar — uses requestAnimationFrame for smooth 60fps ──
function ScrollProgress() {
  const [width, setWidth] = useState(0)
  const rafRef = useRef(null)

  const update = useCallback(() => {
    const el  = document.documentElement
    const pct = el.scrollHeight === el.clientHeight
      ? 0
      : (el.scrollTop / (el.scrollHeight - el.clientHeight)) * 100
    setWidth(Math.min(100, Math.max(0, pct)))
    rafRef.current = null
  }, [])

  useEffect(() => {
    const onScroll = () => {
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(update)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [update])

  return (
    <div
      className="absolute bottom-0 left-0 h-[2px]"
      style={{
        width: `${width}%`,
        background: 'linear-gradient(90deg,#C9A84C,#e8c870)',
        boxShadow: '0 0 8px rgba(201,168,76,0.5)',
        transition: 'width 80ms linear',
      }}
    />
  )
}

export default function Navbar() {
  const [scrolled,    setScrolled]    = useState(false)
  const [mobileOpen,  setMobileOpen]  = useState(false)
  const [dropOpen,    setDropOpen]    = useState(false)
  const { user, logout, getDashboardPath } = useApp()
  const navigate  = useNavigate()
  const location  = useLocation()
  const dropRef   = useRef(null)

  // Scroll detection — passive listener for performance
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30)
    window.addEventListener('scroll', fn, { passive: true })
    fn() // initialise on mount
    return () => window.removeEventListener('scroll', fn)
  }, [])

  // Close menus on route change
  useEffect(() => {
    setDropOpen(false)
    setMobileOpen(false)
  }, [location.pathname])

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropOpen) return
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [dropOpen])

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const ROLE_COLORS = { admin: '#ff6b6b', vet: '#C9A84C', receptionist: '#e8c870', owner: '#7eb5ff' }
  const rc = ROLE_COLORS[user?.role] || '#C9A84C'

  return (
    <motion.nav
      className={clsx(
        'fixed top-0 left-0 right-0 z-50',
        scrolled ? '' : 'bg-transparent'
      )}
      style={scrolled ? {
        background:           'var(--navbar-bg)',
        backdropFilter:       'blur(28px)',
        WebkitBackdropFilter: 'blur(28px)',
        borderBottom:         '1px solid var(--navbar-border)',
      } : {}}
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0,   opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
    >
      <ScrollProgress />

      <div className="max-w-7xl mx-auto px-6 h-[68px] flex items-center justify-between gap-4">

        {/* ── Logo ── */}
        <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
          <img
            src={LOGO_URI}
            alt="Mingalar Pet Clinic"
            className="w-11 h-11 object-contain group-hover:scale-110 transition-transform duration-300"
            style={{ filter: 'drop-shadow(0 0 8px rgba(201,168,76,0.35))' }}
          />
          <div className="hidden sm:block">
            <div className="font-display text-base leading-none" style={{ color: '#C9A84C' }}>Mingalar</div>
            <div className="text-[9px] tracking-[0.15em]" style={{ color: 'rgba(201,168,76,0.45)' }}>PET CLINIC</div>
          </div>
        </Link>

        {/* ── Desktop nav links ── */}
        <div className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map(l => {
            const active = location.pathname === l.to
            return (
              <Link
                key={l.to}
                to={l.to}
                className={clsx(
                  'text-sm font-medium relative group py-1',
                  'transition-colors duration-200'
                )}
                style={{ color: active ? '#C9A84C' : 'var(--text-muted)' }}
              >
                {l.label}
                <span
                  className={clsx(
                    'absolute -bottom-0.5 left-0 right-0 h-px origin-left',
                    'transition-transform duration-250',
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  )}
                  style={{ background: '#C9A84C' }}
                />
              </Link>
            )
          })}
        </div>

        {/* ── Desktop right actions ── */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <>
              <button
                onClick={() => navigate(getDashboardPath(user.role))}
                className="text-sm px-3 py-2 rounded-xl transition-colors duration-200"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                Dashboard
              </button>

              {/* User dropdown */}
              <div className="relative" ref={dropRef}>
                <button
                  onClick={() => setDropOpen(v => !v)}
                  className="flex items-center gap-2.5 rounded-full px-3 py-1.5 transition-all duration-200 hover:bg-white/5"
                  style={{ border: '1px solid var(--border-subtle)' }}
                  aria-expanded={dropOpen}
                  aria-haspopup="true"
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: `${rc}22`, color: rc }}
                  >
                    {user.name?.[0] || '?'}
                  </div>
                  <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                    {user.name?.split(' ')[0]}
                  </span>
                  <ChevronDown
                    size={13}
                    className={clsx('transition-transform duration-200', dropOpen && 'rotate-180')}
                    style={{ color: 'var(--text-faint)' }}
                  />
                </button>

                <AnimatePresence>
                  {dropOpen && (
                    <motion.div
                      className="absolute right-0 top-full mt-2 w-52 rounded-2xl overflow-hidden z-50"
                      style={{
                        background:           'var(--glass-strong-bg)',
                        backdropFilter:       'blur(32px)',
                        WebkitBackdropFilter: 'blur(32px)',
                        border:               '1px solid var(--glass-border)',
                        boxShadow:            'var(--shadow-card)',
                      }}
                      initial={{ opacity: 0, scale: 0.96, y: -6 }}
                      animate={{ opacity: 1, scale: 1,    y: 0  }}
                      exit={{    opacity: 0, scale: 0.96, y: -6 }}
                      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="p-3.5 border-b border-[rgba(201,168,76,0.1)]">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                            style={{ background: `${rc}22`, color: rc }}
                          >
                            {user.name?.[0] || '?'}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{user.name}</div>
                            <div className="text-[10px] truncate"            style={{ color: 'var(--text-faint)' }}>{user.email}</div>
                          </div>
                        </div>
                      </div>

                      <div className="p-1.5">
                        <DropItem icon="📊" label="My Dashboard" onClick={() => navigate(getDashboardPath(user.role))} />
                        {user.role === 'owner' && (
                          <>
                            <DropItem icon="🐾" label="My Pets"           onClick={() => navigate('/dashboard/owner/pets')} />
                            <DropItem icon="📅" label="Book Appointment"  onClick={() => navigate('/booking')} />
                          </>
                        )}
                      </div>

                      <div className="p-1.5 border-t border-[rgba(201,168,76,0.1)]">
                        <button
                          onClick={logout}
                          className="w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-2.5 transition-all duration-150"
                          style={{ color: 'rgba(255,100,100,0.65)' }}
                          onMouseEnter={e => { e.currentTarget.style.color = '#ff6464'; e.currentTarget.style.background = 'rgba(255,100,100,0.06)' }}
                          onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,100,100,0.65)'; e.currentTarget.style.background = '' }}
                        >
                          <span>🚪</span> Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium px-3 py-2 rounded-xl transition-colors duration-200 hover:bg-white/5"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                Sign In
              </Link>
              <MagneticButton as="div" strength={0.3}>
                <Link to="/booking" className="btn-primary py-2.5 text-sm px-5 flex items-center gap-2 pulse-gold">
                  <Calendar size={14} />
                  Book Appointment
                </Link>
              </MagneticButton>
            </>
          )}
        </div>

        {/* ── Mobile: Book CTA + hamburger ── */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />
          <Link to="/booking" className="btn-primary py-2 text-xs px-4 flex items-center gap-1.5">
            <Calendar size={12} /> Book
          </Link>
          <button
            className="p-2 transition-colors duration-200"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
            onClick={() => setMobileOpen(v => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={mobileOpen ? 'x' : 'menu'}
                initial={{ opacity: 0, rotate: -15, scale: 0.8 }}
                animate={{ opacity: 1, rotate: 0,   scale: 1   }}
                exit={{    opacity: 0, rotate:  15, scale: 0.8 }}
                transition={{ duration: 0.15 }}
                className="block"
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* ── Mobile menu ── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="md:hidden border-t px-5 py-4"
            style={{
              background:           'var(--glass-strong-bg)',
              backdropFilter:       'blur(28px)',
              WebkitBackdropFilter: 'blur(28px)',
              borderColor:          'var(--glass-border)',
            }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y:  0 }}
            exit={{    opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <nav className="space-y-0.5 mb-4">
              {NAV_LINKS.map((l, i) => {
                const active = location.pathname === l.to
                return (
                  <motion.div
                    key={l.to}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x:   0 }}
                    transition={{ delay: i * 0.04, duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Link
                      to={l.to}
                      onClick={() => setMobileOpen(false)}
                      className={clsx(
                        'block py-3 px-3 rounded-xl text-sm transition-all duration-150',
                        active
                          ? 'text-[#C9A84C] bg-[rgba(201,168,76,0.08)]'
                          : 'hover:bg-[rgba(201,168,76,0.05)]'
                      )}
                      style={{ color: active ? undefined : 'var(--text-muted)' }}
                    >
                      {l.label}
                    </Link>
                  </motion.div>
                )
              })}
            </nav>

            {user ? (
              <div className="border-t border-[rgba(201,168,76,0.1)] pt-4 space-y-1">
                <div className="flex items-center gap-3 px-3 py-2 mb-2">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: `${rc}22`, color: rc }}
                  >
                    {user.name?.[0] || '?'}
                  </div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{user.name}</div>
                    <div className="text-xs capitalize"    style={{ color: 'var(--text-faint)' }}>{user.role}</div>
                  </div>
                </div>
                <DropItem icon="📊" label="My Dashboard" onClick={() => { navigate(getDashboardPath(user.role)); setMobileOpen(false) }} />
                <button
                  onClick={() => { logout(); setMobileOpen(false) }}
                  className="w-full text-left px-3 py-3 rounded-xl text-sm flex items-center gap-2.5 transition-colors duration-150"
                  style={{ color: 'rgba(255,100,100,0.65)' }}
                >
                  🚪 Sign Out
                </button>
              </div>
            ) : (
              <div className="border-t border-[rgba(201,168,76,0.1)] pt-4 flex items-center gap-3">
                <Link to="/login"   className="btn-ghost   flex-1 justify-center text-sm py-3" onClick={() => setMobileOpen(false)}>Sign In</Link>
                <Link to="/booking" className="btn-primary flex-1 justify-center text-sm"      onClick={() => setMobileOpen(false)}>Book Now</Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}

// ── Reusable dropdown / mobile menu item ──
function DropItem({ icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-2.5 transition-all duration-150"
      style={{ color: 'var(--text-muted)' }}
      onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-hover)' }}
      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)';   e.currentTarget.style.background = '' }}
    >
      <span>{icon}</span> {label}
    </button>
  )
}
