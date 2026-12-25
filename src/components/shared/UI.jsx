import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { X } from 'lucide-react'
import clsx from 'clsx'

// ── Animated Counter ──────────────────────────────────────────────
function useCounter(target, duration = 1600, inView) {
  const [val, setVal] = useState(0)
  const numStr = String(target).replace(/[^0-9.]/g, '')
  const num    = parseFloat(numStr) || 0
  useEffect(() => {
    if (!inView) return
    const start = performance.now()
    const tick  = (now) => {
      const p = Math.min((now - start) / duration, 1)
      const e = 1 - Math.pow(2, -10 * p)
      setVal(Math.round(e * num))
      if (p < 1) requestAnimationFrame(tick)
      else setVal(num)
    }
    requestAnimationFrame(tick)
  }, [inView, num, duration])
  return val
}

// ── Badge ─────────────────────────────────────────────────────────
export function Badge({ variant = 'gray', children, className }) {
  const variants = {
    green: 'badge-gold', amber: 'badge-amber', red: 'badge-red',
    blue: 'badge-blue', purple: 'badge-purple', gray: 'badge-gray', teal: 'bg-teal/10 text-teal',
  }
  return <span className={clsx('badge', variants[variant], className)}>{children}</span>
}

// ── Status Badge ──────────────────────────────────────────────────
export function StatusBadge({ status }) {
  const map = {
    confirmed: ['green', '✓ Confirmed'], pending: ['amber', '⏳ Pending'],
    completed: ['gray', '✓ Completed'], cancelled: ['red', '✕ Cancelled'],
    waiting: ['blue', '● Waiting'], 'in-room': ['green', '▶ In Room'],
    'in_progress': ['green', '▶ In Progress'], active: ['green', 'Active'],
    inactive: ['gray', 'Inactive'], paid: ['green', '✓ Paid'], overdue: ['red', '⚠ Overdue'],
    upcoming: ['amber', '⚡ Due Soon'], ok: ['green', '✓ Up to Date'],
  }
  const [variant, label] = map[status] || ['gray', status]
  return <Badge variant={variant}>{label}</Badge>
}

// ── Modal ─────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, size = 'md' }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={clsx('modal-box', size === 'lg' && 'modal-box-lg')}
            initial={{ opacity: 0, scale: 0.88, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', damping: 22, stiffness: 320 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-7 py-5"
              style={{ borderBottom: '1px solid rgba(201,168,76,0.12)' }}>
              <h2 className="font-display text-xl" style={{ color: 'var(--text-primary)' }}>{title}</h2>
              <motion.button onClick={onClose} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200"
                style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-faint)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(220,60,60,0.12)'; e.currentTarget.style.color = '#dc3c3c' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = 'var(--text-faint)' }}>
                <X size={15} />
              </motion.button>
            </div>
            <div className="px-7 py-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── Spinner ───────────────────────────────────────────────────────
export function Spinner({ size = 'md', color = 'gold' }) {
  const sizes = { sm: 'w-4 h-4 border', md: 'w-6 h-6 border-2', lg: 'w-10 h-10 border-2' }
  return (
    <div className={clsx(sizes[size], 'rounded-full animate-spin',
      color === 'gold' ? 'border-[rgba(201,168,76,0.2)] border-t-[#C9A84C]' : 'border-white/20 border-t-white'
    )} />
  )
}

// ── Loading Screen ────────────────────────────────────────────────
export function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 relative overflow-hidden"
      style={{ background: 'var(--bg-2)' }}>
      {/* Ambient glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-96 h-96 rounded-full animate-pulse"
          style={{ background: 'radial-gradient(circle, rgba(201,168,76,0.06), transparent 70%)', filter: 'blur(40px)' }} />
      </div>
      <motion.div className="relative z-10"
        animate={{ scale: [1, 1.08, 1], rotateZ: [0, 5, -5, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
          style={{ background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.2)', boxShadow: '0 0 30px rgba(201,168,76,0.12)' }}>
          🐾
        </div>
      </motion.div>
      <div className="w-6 h-6 rounded-full border-2 animate-spin z-10"
        style={{ borderColor: 'rgba(201,168,76,0.2)', borderTopColor: '#C9A84C' }} />
      <motion.p className="text-sm z-10 animate-pulse" style={{ color: 'rgba(201,168,76,0.5)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        Loading Mingalar Pet Clinic...
      </motion.p>
    </div>
  )
}

// ── Stat Card — with counter animation + spotlight + hover shimmer ─
export function StatCard({ icon, value, label, change, changeUp, color = 'green', delay = 0 }) {
  const ref    = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-30px' })
  const [spotPos, setSpotPos] = useState({ x: 0, y: 0, show: false })

  // Parse trailing chars like "+" or "%"
  const numStr   = String(value).replace(/[^0-9.]/g, '')
  const trailing = String(value).replace(/^[\d.,]+/, '')
  const counted  = useCounter(value, 1400, inView)
  const display  = Number(numStr) >= 1000 ? counted.toLocaleString() : String(counted)

  const colors = {
    green:  'bg-[rgba(201,168,76,0.12)] text-[#C9A84C]',
    amber:  'bg-[rgba(232,200,112,0.1)] text-[#e8c870]',
    blue:   'bg-[rgba(126,181,255,0.1)] text-[#7eb5ff]',
    red:    'bg-red/10 text-red',
    purple: 'bg-purple/10 text-purple',
    teal:   'bg-teal/10 text-teal',
  }

  return (
    <motion.div ref={ref}
      className="stat-card relative overflow-hidden"
      initial={{ opacity: 0, y: 22 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      onMouseMove={e => {
        const r = ref.current?.getBoundingClientRect()
        if (r) setSpotPos({ x: e.clientX - r.left, y: e.clientY - r.top, show: true })
      }}
      onMouseLeave={() => setSpotPos(p => ({ ...p, show: false }))}
    >
      {/* Spotlight */}
      {spotPos.show && (
        <div className="absolute pointer-events-none rounded-full transition-opacity"
          style={{ width: 200, height: 200, left: spotPos.x - 100, top: spotPos.y - 100, zIndex: 0,
            background: 'radial-gradient(circle, rgba(201,168,76,0.07) 0%, transparent 70%)' }} />
      )}
      <div className="relative z-10">
        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3', colors[color])}>
          {icon}
        </div>
        <div className="font-display text-3xl leading-none mb-1 counter-glow"
          style={{ color: 'var(--text-primary)' }}>
          {typeof value === 'string' && isNaN(Number(numStr)) ? value : `${display}${trailing}`}
        </div>
        <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-faint)' }}>{label}</div>
        {change && (
          <div className={clsx('text-xs flex items-center gap-1', changeUp ? 'text-[#C9A84C]' : 'text-red')}>
            {changeUp ? '▲' : '▼'} {change}
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ── Empty State ───────────────────────────────────────────────────
export function EmptyState({ icon = '🐾', title, desc, action }) {
  return (
    <motion.div className="flex flex-col items-center justify-center py-16 px-4 text-center"
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <motion.div className="text-5xl mb-4"
        animate={{ y: [0, -8, 0] }} transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}>
        {icon}
      </motion.div>
      <h3 className="font-display text-xl mb-2" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      {desc && <p className="text-sm mb-6 max-w-xs" style={{ color: 'var(--text-faint)' }}>{desc}</p>}
      {action}
    </motion.div>
  )
}

// ── Avatar ────────────────────────────────────────────────────────
export function Avatar({ initials, color = 'green', size = 'md', emoji }) {
  const sizes  = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg', xl: 'w-20 h-20 text-2xl' }
  const colors = {
    green: 'bg-[rgba(201,168,76,0.12)] text-[#C9A84C]', amber: 'bg-[rgba(232,200,112,0.1)] text-[#e8c870]',
    blue: 'bg-[rgba(126,181,255,0.1)] text-[#7eb5ff]',  red: 'bg-red/10 text-red', purple: 'bg-purple/10 text-purple',
  }
  return (
    <div className={clsx('rounded-full flex items-center justify-center font-bold flex-shrink-0', sizes[size], colors[color])}>
      {emoji || initials}
    </div>
  )
}

// ── Table Wrapper ─────────────────────────────────────────────────
export function TableWrap({ children }) {
  return (
    <div className="overflow-x-auto rounded-2xl" style={{ border: '1px solid rgba(255,255,255,0.05)' }}>
      <table className="data-table">{children}</table>
    </div>
  )
}

// ── Progress Bar ──────────────────────────────────────────────────
export function ProgressBar({ value, color = 'gold', animated = true }) {
  const ref    = useRef(null)
  const inView = useInView(ref, { once: true })
  const colorMap = {
    gold:  'linear-gradient(90deg,#C9A84C,#f0d080)',
    amber: 'linear-gradient(90deg,#e8c870,#f0d080)',
    red:   'linear-gradient(90deg,#ff6b6b,#ff9999)',
    blue:  'linear-gradient(90deg,#7eb5ff,#aacfff)',
  }
  return (
    <div ref={ref} className="progress-bar w-full flex-1">
      <motion.div className="progress-fill"
        initial={{ width: 0 }}
        animate={inView ? { width: `${Math.min(value, 100)}%` } : {}}
        transition={{ duration: 0.9, ease: [0.34, 1.56, 0.64, 1] }}
        style={{ background: colorMap[color] || colorMap.gold }}
      />
    </div>
  )
}

// ── Section Header ────────────────────────────────────────────────
export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
      <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <h2 className="font-display text-2xl" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        {subtitle && <p className="text-sm mt-1" style={{ color: 'var(--text-faint)' }}>{subtitle}</p>}
      </motion.div>
      {action && <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>{action}</motion.div>}
    </div>
  )
}

// ── Card — with spotlight ─────────────────────────────────────────
export function Card({ children, className, hover = false, glow }) {
  const ref = useRef(null)
  const [spot, setSpot] = useState({ x: 0, y: 0, show: false })
  const glowColors = { green: 'hover:shadow-gold-glow', amber: 'hover:shadow-[0_0_30px_rgba(232,200,112,0.3)]' }

  return (
    <div ref={ref}
      className={clsx('glass rounded-2xl p-5 relative overflow-hidden',
        hover && 'transition-all duration-300 cursor-pointer hover:border-white/10 hover:-translate-y-1',
        glow && glowColors[glow], className)}
      onMouseMove={e => {
        const r = ref.current?.getBoundingClientRect()
        if (r) setSpot({ x: e.clientX - r.left, y: e.clientY - r.top, show: true })
      }}
      onMouseLeave={() => setSpot(p => ({ ...p, show: false }))}>
      {spot.show && (
        <div className="absolute pointer-events-none rounded-full"
          style={{ width: 240, height: 240, left: spot.x - 120, top: spot.y - 120, zIndex: 0,
            background: 'radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)' }} />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  )
}
