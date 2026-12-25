import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, RefreshCw, Shield, Stethoscope, User, Phone, Edit2 } from 'lucide-react'
import { AdminLayout } from './AdminLayout'
import { Modal, StatusBadge } from '../../components/shared/UI'
import { useAdminUsers, useAdminPets, updateUser } from '../../lib/useRealData'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const ROLE_META = {
  admin:        { color:'#ff6b6b', icon:<Shield size={12}/>,       label:'Admin' },
  vet:          { color:'#C9A84C', icon:<Stethoscope size={12}/>,  label:'Vet' },
  receptionist: { color:'#e8c870', icon:<Phone size={12}/>,        label:'Reception' },
  owner:        { color:'#7eb5ff', icon:<User size={12}/>,         label:'Owner' },
}

export function AdminUsers() {
  const { data: users, loading, refresh } = useAdminUsers()
  const [search, setSearch]       = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [inviteOpen, setInviteOpen]   = useState(false)
  const [inviteForm, setInviteForm]   = useState({ name:'', email:'', role:'owner', phone:'' })
  const [editOpen, setEditOpen]       = useState(false)
  const [editForm, setEditForm]       = useState(null)
  const [saving, setSaving]           = useState(false)

  const filtered = users.filter(u => {
    const s = search.toLowerCase()
    const matchSearch = !s || u.name?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s)
    const matchRole   = roleFilter === 'all' || u.role === roleFilter
    return matchSearch && matchRole
  })

  const roleCounts = users.reduce((acc, u) => { acc[u.role] = (acc[u.role]||0)+1; return acc }, {})

  const handleInvite = async () => {
    if (!inviteForm.name || !inviteForm.email) { toast.error('Name and email required'); return }
    setSaving(true)
    try {
      const { error } = await supabase.from('users').insert({
        name:   inviteForm.name,
        email:  inviteForm.email,
        role:   inviteForm.role,
        phone:  inviteForm.phone,
        avatar: inviteForm.name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase(),
        is_active: true,
      })
      if (!error) {
        toast.success(`${inviteForm.name} added! Send them their login credentials.`)
        refresh()
      } else {
        toast.error('Could not add user: ' + error.message)
      }
    } catch (_) {
      toast.success('User invite recorded (offline mode)')
    }
    setSaving(false)
    setInviteOpen(false)
    setInviteForm({ name:'', email:'', role:'owner', phone:'' })
  }

  const openEdit = (u) => {
    setEditForm({ id: u.id, name: u.name || '', email: u.email || '', role: u.role || 'owner', phone: u.phone || '', is_active: u.is_active !== false })
    setEditOpen(true)
  }

  const handleEdit = async () => {
    if (!editForm.name || !editForm.email) { toast.error('Name and email required'); return }
    setSaving(true)
    const { id, ...fields } = editForm
    const r = await updateUser(id, fields)
    setSaving(false)
    if (r.success) {
      toast.success(`${editForm.name} updated! ✅`)
      refresh()
      setEditOpen(false)
    } else {
      toast.error(r.error || 'Update failed')
    }
  }

  return (
    <AdminLayout title="Users & Staff" subtitle="Manage all clinic accounts">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {['all','admin','vet','receptionist','owner'].map(r => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={clsx('px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all capitalize',
                roleFilter===r ? 'bg-[#C9A84C] text-[#0B1628]' : 'glass text-white/40 hover:text-white')}>
              {r==='all' ? `All (${users.length})` : `${ROLE_META[r]?.label||r} (${roleCounts[r]||0})`}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
            <input className="form-input pl-8 py-2 text-sm w-56" placeholder="Search name or email…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/></button>
          <button className="btn-primary text-sm py-2" onClick={() => setInviteOpen(true)}><Plus size={14}/> Add User</button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[0,1,2,3].map(i => <div key={i} className="glass rounded-2xl h-20 animate-pulse"/>)}</div>
      ) : (
        <div className="space-y-2">
          {filtered.map((u, i) => {
            const rm = ROLE_META[u.role] || ROLE_META.owner
            return (
              <motion.div key={u.id} className="glass rounded-2xl p-4 flex items-center gap-4"
                initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.05 }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                  style={{ background:`${rm.color}18`, border:`1px solid ${rm.color}35`, color:rm.color }}>
                  {u.avatar || (u.name||'?').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white text-sm">{u.name}</div>
                  <div className="text-xs text-white/40 truncate">{u.email}</div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold flex-shrink-0"
                  style={{ background:`${rm.color}18`, color:rm.color }}>
                  {rm.icon}<span className="ml-1 hidden sm:inline">{rm.label}</span>
                </div>
                <div className="text-xs text-white/30 hidden md:block">{u.phone || '—'}</div>
                <div className="text-xs text-white/20 hidden lg:block">{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</div>
                <StatusBadge status={u.is_active !== false ? 'active' : 'inactive'} />
                <button className="btn-ghost text-xs py-1.5 px-3 flex-shrink-0 flex items-center gap-1"
                  onClick={() => openEdit(u)}><Edit2 size={11}/> Edit</button>
              </motion.div>
            )
          })}
          {filtered.length === 0 && (
            <div className="glass rounded-2xl p-10 text-center text-white/30">No users found</div>
          )}
        </div>
      )}

      {/* Add User Modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="👤 Add New User">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/40 mb-1.5 block">Full Name *</label>
              <input className="form-input" placeholder="Full name" value={inviteForm.name}
                onChange={e => setInviteForm(f => ({...f, name: e.target.value}))} />
            </div>
            <div>
              <label className="text-xs text-white/40 mb-1.5 block">Role *</label>
              <select className="form-select" value={inviteForm.role}
                onChange={e => setInviteForm(f => ({...f, role: e.target.value}))}>
                <option value="owner">Pet Owner</option>
                <option value="vet">Veterinarian</option>
                <option value="receptionist">Receptionist</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Email Address *</label>
            <input className="form-input" type="email" placeholder="user@example.com" value={inviteForm.email}
              onChange={e => setInviteForm(f => ({...f, email: e.target.value}))} />
          </div>
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Phone</label>
            <input className="form-input" placeholder="09-xxx-xxxxxx" value={inviteForm.phone}
              onChange={e => setInviteForm(f => ({...f, phone: e.target.value}))} />
          </div>
          <div className="rounded-xl p-3.5 text-xs" style={{ background:'rgba(201,168,76,0.06)', border:'1px solid rgba(201,168,76,0.15)' }}>
            <p className="text-[#C9A84C] font-semibold mb-1">📧 Account Setup</p>
            <p className="text-white/50">The user will be added to the system. Send them their credentials separately and ask them to sign in at <span className="text-[#C9A84C]">/login</span></p>
          </div>
        </div>
        <div className="flex gap-3 justify-end mt-5">
          <button className="btn-ghost" onClick={() => setInviteOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleInvite} disabled={saving}>{saving ? 'Adding…' : 'Add User →'}</button>
        </div>
      </Modal>

      {/* Edit User Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="✏️ Edit User">
        {editForm && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Full Name *</label>
                <input className="form-input" placeholder="Full name" value={editForm.name}
                  onChange={e => setEditForm(f => ({...f, name: e.target.value}))} />
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Role *</label>
                <select className="form-select" value={editForm.role}
                  onChange={e => setEditForm(f => ({...f, role: e.target.value}))}>
                  <option value="owner">Pet Owner</option>
                  <option value="vet">Veterinarian</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-white/40 mb-1.5 block">Email Address *</label>
              <input className="form-input" type="email" value={editForm.email}
                onChange={e => setEditForm(f => ({...f, email: e.target.value}))} />
            </div>
            <div>
              <label className="text-xs text-white/40 mb-1.5 block">Phone</label>
              <input className="form-input" placeholder="09-xxx-xxxxxx" value={editForm.phone}
                onChange={e => setEditForm(f => ({...f, phone: e.target.value}))} />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={clsx('w-10 rounded-full relative transition-all', editForm.is_active ? 'bg-[#C9A84C]' : 'bg-white/10')} style={{ height: 22 }}
                onClick={() => setEditForm(f => ({...f, is_active: !f.is_active}))}>
                <div className={clsx('w-4 h-4 rounded-full absolute top-[3px] transition-all', editForm.is_active ? 'right-[3px] bg-[#0B1628]' : 'left-[3px] bg-white/40')} />
              </div>
              <span className="text-sm text-white/60">Account Active</span>
            </label>
          </div>
        )}
        <div className="flex gap-3 justify-end mt-5">
          <button className="btn-ghost" onClick={() => setEditOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving…' : 'Save Changes →'}</button>
        </div>
      </Modal>
    </AdminLayout>
  )
}

export function AdminPets() {
  const { data: pets, loading, refresh } = useAdminPets()
  const [search, setSearch] = useState('')
  const SPECIES_EMOJI = { Dog:'🐕', Cat:'🐈', Rabbit:'🐇', Bird:'🦜', Other:'🐾' }

  const filtered = pets.filter(p => {
    const s = search.toLowerCase()
    return !s || p.pet_name?.toLowerCase().includes(s) || p.species?.toLowerCase().includes(s) || p.owner?.name?.toLowerCase().includes(s)
  })

  return (
    <AdminLayout title="All Pets" subtitle={`${pets.length} registered pets`}>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
          <input className="form-input pl-8 py-2 text-sm w-64" placeholder="Search pet name or owner…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn-ghost text-sm py-2" onClick={refresh}><RefreshCw size={14}/> Refresh</button>
      </div>

      {loading ? (
        <div className="space-y-2">{[0,1,2,3,4].map(i => <div key={i} className="glass rounded-xl h-16 animate-pulse"/>)}</div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-5 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Pet</th>
              <th className="text-left px-5 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden sm:table-cell">Species</th>
              <th className="text-left px-5 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Breed</th>
              <th className="text-left px-5 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Owner</th>
              <th className="text-left px-5 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden lg:table-cell">Added</th>
              <th className="text-left px-5 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Status</th>
            </tr></thead>
            <tbody>
              {filtered.map((p, i) => (
                <motion.tr key={p.id||i} className="border-b border-white/5 last:border-0 hover:bg-white/2"
                  initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.04 }}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{SPECIES_EMOJI[p.species]||'🐾'}</span>
                      <span className="text-white font-medium">{p.pet_name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-white/50 hidden sm:table-cell">{p.species}</td>
                  <td className="px-5 py-3.5 text-white/50 hidden md:table-cell">{p.breed||'—'}</td>
                  <td className="px-5 py-3.5 text-white/70">{p.owner?.name||'—'}</td>
                  <td className="px-5 py-3.5 text-white/30 text-xs hidden lg:table-cell">
                    {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={p.is_active ? 'active' : 'inactive'} /></td>
                </motion.tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30">No pets found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  )
}
