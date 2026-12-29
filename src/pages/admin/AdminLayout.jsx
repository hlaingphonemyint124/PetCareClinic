import { ProfileMenu } from '../../components/shared/HeaderMenus'
import HeaderInbox from '../../components/shared/HeaderInbox'
import CountUp from '../../components/shared/CountUp'
import { ThemeToggle } from '../../components/ui/ThemeToggle'
import { motion } from 'framer-motion'
import Sidebar from '../../components/layout/Sidebar'
import toast from 'react-hot-toast'

export function AdminLayout({ title, subtitle, children, action }) {
  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-1)' }}>
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="app-header h-[64px] border-b border-[rgba(201,168,76,0.1)] flex items-center justify-between px-6 flex-shrink-0"
          style={{ background: 'var(--navbar-bg)', backdropFilter: 'blur(24px)', borderBottom:'1px solid rgba(201,168,76,0.1)' }}>
          <div>
            <h1 className="text-white font-semibold text-sm leading-none">{title}</h1>
            {subtitle && <p className="text-white/25 text-xs mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <HeaderInbox />
            <ProfileMenu />
            {action && <div>{action}</div>}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto" style={{ background: 'var(--bg-1)' }}>
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  )
}

const COLORS = {
  green:  { bg: 'rgba(201,168,76,0.08)',  border: 'rgba(201,168,76,0.15)',  text: '#C9A84C',  shadow: '0 0 30px rgba(201,168,76,0.08)' },
  amber:  { bg: 'rgba(232,200,112,0.08)', border: 'rgba(232,200,112,0.15)', text: '#e8c870',  shadow: '0 0 30px rgba(232,200,112,0.08)' },
  blue:   { bg: 'rgba(126,181,255,0.08)', border: 'rgba(126,181,255,0.15)', text: '#7eb5ff',  shadow: '0 0 30px rgba(126,181,255,0.08)' },
  red:    { bg: 'rgba(255,77,109,0.08)', border: 'rgba(255,77,109,0.15)', text: '#ff4d6d',  shadow: '0 0 30px rgba(255,77,109,0.08)' },
  purple: { bg: 'rgba(180,138,255,0.08)',border: 'rgba(180,138,255,0.15)',text: '#b48aff',  shadow: '0 0 30px rgba(180,138,255,0.08)' },
  teal:   { bg: 'rgba(45,212,191,0.08)', border: 'rgba(45,212,191,0.15)', text: '#2dd4bf',  shadow: '0 0 30px rgba(45,212,191,0.08)' },
}

export function PremiumStat({ icon, value, label, change, changeUp, color, delay = 0, glow }) {
  const c = COLORS[color] || COLORS.green
  return (
    <motion.div
      className="relative rounded-2xl p-5 overflow-hidden cursor-default group"
      style={{ background: 'rgba(var(--card-rgb),0.8)', border: `1px solid ${c.border}`, boxShadow: glow ? c.shadow : 'none' }}
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.5 }}
      whileHover={{ y: -3, boxShadow: c.shadow.replace('0.08','0.18') }}>
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-20 pointer-events-none"
        style={{ background: `radial-gradient(circle, ${c.text}, transparent)`, filter: 'blur(20px)', transform: 'translate(30%,-30%)' }} />
      <div className="relative z-10">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-4"
          style={{ background: c.bg, border: `1px solid ${c.border}` }}>{icon}</div>
        <div className="font-display text-3xl text-white leading-none mb-1.5"><CountUp value={value} /></div>
        <div className="text-white/35 text-xs font-medium mb-2">{label}</div>
        {change && (
          <div className={`flex items-center gap-1 text-xs font-medium ${changeUp ? 'text-[#C9A84C]' : 'text-red'}`}>
            <span>{changeUp ? '↑' : '↓'}</span><span>{change}</span>
          </div>
        )}
      </div>
    </motion.div>
  )
}
