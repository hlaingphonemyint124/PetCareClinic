import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Settings } from 'lucide-react'
import { useApp } from '../../lib/AppContext'
import { useLive } from '../../lib/live'
import { supabase } from '../../lib/supabase'

function Menu({ label, button, children }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const close = e => (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [])
  return (
    <div ref={box} className="relative">
      <button type="button" className="theme-btn relative" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{button}</button>
      {open && <div className="header-menu fade-up">{children}</div>}
    </div>
  )
}

export function Notifications() {
  const { user } = useApp()
  const [items, setItems] = useState([])
  const load = useCallback(async () => {
    let q = supabase.from('appointments').select('id,service_name,appointment_date,status,pets!inner(pet_name,owner_id)')
      .gte('appointment_date', new Date(Date.now() - 36e5).toISOString()).in('status', ['pending', 'confirmed']).order('appointment_date').limit(8)
    if (user.role === 'owner') q = q.eq('pets.owner_id', user.id)
    if (user.role === 'vet') q = q.eq('vet_id', user.id)
    const { data } = await q
    setItems(data || [])
  }, [user.id, user.role])
  useEffect(() => { load() }, [load])
  useLive(load)
  const to = `/dashboard/${{ owner: 'owner/appointments', vet: 'vet/schedule', receptionist: 'reception/appointments' }[user.role]}`
  return (
    <Menu label={`Notifications: ${items.length}`} button={<><Bell size={17} />{items.length > 0 && <span className="header-badge">{items.length}</span>}</>}>
      <h2 className="font-semibold text-sm p-3">Upcoming appointments</h2>
      {items.map(a => (
        <Link key={a.id} to={to} className="block px-3 py-2 header-item">
          <span className="block text-sm truncate">{a.pets?.pet_name} · {a.service_name}</span>
          <span className="block text-xs opacity-60">{new Date(a.appointment_date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Yangon' })} · {a.status}</span>
        </Link>
      ))}
      {!items.length && <p className="px-3 pb-4 text-sm opacity-60">Nothing coming up.</p>}
    </Menu>
  )
}

export function ProfileMenu() {
  const { user, logout } = useApp()
  const navigate = useNavigate()
  const face = user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full rounded-full object-cover" /> : <b>{(user.name || '?')[0]}</b>
  return (
    <Menu label="Your profile" button={face}>
      <div className="p-3">
        <p className="font-semibold text-sm truncate">{user.name}</p>
        <p className="text-xs opacity-60 truncate">{user.email} · {user.role}</p>
      </div>
      <Link to="/dashboard/settings" className="flex items-center gap-2 px-3 py-2 text-sm header-item"><Settings size={15} /> Profile and account settings</Link>
      <button type="button" className="flex items-center gap-2 px-3 py-3 text-sm w-full header-item" onClick={async () => { await logout(); navigate('/login') }}><LogOut size={15} /> Sign out</button>
    </Menu>
  )
}
