import { useState } from 'react'
import { motion } from 'framer-motion'
import { RefreshCw, Search, Filter } from 'lucide-react'
import { AdminLayout } from './AdminLayout'
import { StatusBadge, Modal, SectionHeader } from '../../components/shared/UI'
import { useAllAppointments, updateAppointmentStatus } from '../../lib/useRealData'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const STATUS_OPTS = ['all','pending','confirmed','in_progress','completed','cancelled','no_show']

export function AdminAppointments() {
  const { data, loading, refresh } = useAllAppointments(200)
  const [search,  setSearch]  = useState('')
  const [filter,  setFilter]  = useState('all')
  const [selected, setSelected] = useState(null)

  const filtered = data.filter(a => {
    const pet   = (a.pets?.pet_name || a.pet_name || '').toLowerCase()
    const owner = (a.owner?.name    || a.owner_name || '').toLowerCase()
    const vet   = (a.vet?.name      || '').toLowerCase()
    const s     = search.toLowerCase()
    const matchSearch = !s || pet.includes(s) || owner.includes(s) || vet.includes(s)
    const matchStatus = filter === 'all' || a.status === filter
    return matchSearch && matchStatus
  })

  const counts = STATUS_OPTS.slice(1).reduce((acc, st) => {
    acc[st] = data.filter(a => a.status === st).length; return acc
  }, {})

  const fmt = (ts) => {
    if (!ts) return '—'
    try { return new Date(ts).toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) }
    catch { return ts }
  }

  const handleStatusChange = async (id, status) => {
    const r = await updateAppointmentStatus(id, status)
    if (r.success) { toast.success('Status updated'); refresh() }
    else toast.error(r.error || 'Update failed')
  }

  return (
    <AdminLayout title="Appointments" subtitle={`${data.length} total · ${counts.confirmed||0} confirmed · ${counts.in_progress||0} in progress`}>
      <div className="flex flex-col gap-4 mb-6">
        {/* Status filter pills */}
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTS.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={clsx('px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all',
                filter===s ? 'bg-[#C9A84C] text-[#0B1628]' : 'glass text-white/40 hover:text-white/70')}>
              {s==='all' ? `All (${data.length})` : `${s.replace('_',' ')} (${counts[s]||0})`}
            </button>
          ))}
        </div>
        {/* Search + refresh */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
            <input className="form-input pl-8 py-2 text-sm" placeholder="Search pet, owner, vet…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn-ghost text-sm py-2 px-3" onClick={refresh}>
            <RefreshCw size={14}/> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">{[0,1,2,3,4,5].map(i => <div key={i} className="glass rounded-xl h-14 animate-pulse"/>)}</div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Pet / Owner</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Service</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden lg:table-cell">Vet</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Date & Time</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Status</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map((a, i) => {
                const petName   = a.pets?.pet_name || a.pet_name || '—'
                const ownerName = a.owner?.name    || a.owner_name || '—'
                const vetName   = a.vet?.name      || '—'
                const svcName   = a.services?.service_name || a.service_name || '—'
                return (
                  <motion.tr key={a.id||i} className="border-b border-white/5 last:border-0 hover:bg-white/2 cursor-pointer"
                    onClick={() => setSelected(a)}
                    initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.03 }}>
                    <td className="px-4 py-3">
                      <div className="text-white font-medium text-sm">{petName}</div>
                      <div className="text-white/35 text-xs">👤 {ownerName}</div>
                    </td>
                    <td className="px-4 py-3 text-white/50 text-xs hidden md:table-cell">{svcName}</td>
                    <td className="px-4 py-3 text-white/50 text-xs hidden lg:table-cell">{vetName}</td>
                    <td className="px-4 py-3 text-white/50 text-xs">{fmt(a.appointment_date)}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <select className="text-xs bg-transparent border border-white/10 rounded-lg px-2 py-1 text-white/50 cursor-pointer"
                        value={a.status} onChange={e => handleStatusChange(a.id, e.target.value)}>
                        {['pending','confirmed','in_progress','completed','cancelled','no_show'].map(s => (
                          <option key={s} value={s} className="bg-[#0d1a2e] capitalize">{s.replace('_',' ')}</option>
                        ))}
                      </select>
                    </td>
                  </motion.tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-white/30">No appointments found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="📅 Appointment Details" size="lg">
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Pet',     selected.pets?.pet_name || '—'],
                ['Owner',   selected.owner?.name    || '—'],
                ['Vet',     selected.vet?.name      || '—'],
                ['Service', selected.services?.service_name || selected.service_name || '—'],
                ['Date',    fmt(selected.appointment_date)],
                ['Room',    selected.room || '—'],
                ['Status',  selected.status],
                ['Notes',   selected.notes || '—'],
              ].map(([k, v]) => (
                <div key={k}>
                  <div className="text-xs text-white/30 mb-1">{k}</div>
                  <div className="text-white">{v}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button className="btn-ghost text-xs py-2" onClick={() => setSelected(null)}>Close</button>
              <button className="btn-primary text-xs py-2" onClick={() => { handleStatusChange(selected.id, 'confirmed'); setSelected(null) }}>Confirm</button>
              <button className="btn-danger text-xs py-2" onClick={() => { handleStatusChange(selected.id, 'cancelled'); setSelected(null) }}>Cancel</button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}
