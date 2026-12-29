import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, Mail } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'

export default function HeaderInbox() {
  const [data, setData] = useState({ visits: [], mail: [], error: false })
  const [open, setOpen] = useState(null)
  const box = useRef(null)
  const { pathname } = useLocation()
  const load = useCallback(async () => {
    const [v, m] = await Promise.all([
      supabase.from('appointments').select('id,service_name,appointment_date,pets(name:pet_name)', { count: 'exact' }).eq('status', 'pending').order('created_at', { ascending: false }).limit(8),
      supabase.from('contact_messages').select('id,name,subject', { count: 'exact' }).eq('is_read', false).order('created_at', { ascending: false }).limit(8),
    ])
    setData({ visits: v.data || [], mail: m.data || [], visitCount: v.count || 0, mailCount: m.count || 0, error: !!(v.error || m.error) })
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  useEffect(() => setOpen(null), [pathname])
  useEffect(() => {
    const close = e => (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) && setOpen(null)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [])

  const menus = {
    bell: { Icon: Bell, title: 'Pending appointments', count: data.visitCount, to: '/dashboard/admin/appointments',
      rows: data.visits.map(a => [a.id, `${a.pets?.name || 'Pet'} · ${a.service_name || 'Visit'}`, new Date(a.appointment_date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Yangon' })]) },
    mail: { Icon: Mail, title: 'Unread messages', count: data.mailCount, to: '/dashboard/admin/messages',
      rows: data.mail.map(m => [m.id, m.name, m.subject]) },
  }
  const menu = menus[open]
  return (
    <div ref={box} className="relative flex gap-2">
      {Object.entries(menus).map(([key, m]) => (
        <button key={key} type="button" className="theme-btn relative" aria-label={`${m.title}: ${m.count || 0}`} aria-expanded={open === key} onClick={() => { setOpen(open === key ? null : key); load() }}>
          <m.Icon size={17} />
          {m.count > 0 && <span className="header-badge">{m.count > 99 ? '99+' : m.count}</span>}
        </button>
      ))}
      {menu && (
        <div className="header-menu fade-up" role="dialog" aria-label={menu.title}>
          <h2 className="font-semibold text-sm p-3">{menu.title}</h2>
          <div className="max-h-80 overflow-y-auto">
            {menu.rows.map(([id, main, sub]) => (
              <Link key={id} to={menu.to} className="block px-3 py-2 header-item">
                <span className="block text-sm truncate">{main}</span>
                <span className="block text-xs opacity-60 truncate">{sub}</span>
              </Link>
            ))}
            {!menu.rows.length && <p className="px-3 py-4 text-sm opacity-60">{data.error ? 'Could not load. Please refresh.' : 'You are all caught up.'}</p>}
          </div>
          <Link to={menu.to} className="btn-primary m-3 !flex">View all</Link>
        </div>
      )}
    </div>
  )
}
