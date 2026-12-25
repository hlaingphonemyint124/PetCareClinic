import Catalog from './Catalog'
import CoverPicker from './CoverPicker'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, RefreshCw, Edit2, Eye, EyeOff } from 'lucide-react'
import { AdminLayout } from './AdminLayout'
import { StatusBadge, Modal, SectionHeader, Card } from '../../components/shared/UI'
import { useAdminServices, useAdminBlogPosts, updateService, saveBlogPost } from '../../lib/useRealData'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/AppContext'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CATEGORIES = ['consultation','vaccination','diagnostics','surgery','dental','grooming','boarding','emergency','other']

// Strip columns Supabase won't accept on write
async function remove(table, row, name, refresh) {
  if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
  const { data, error } = await supabase.from(table).delete().eq('id', row.id).select('id')
  if (error || !data?.length) return toast.error(error?.message || 'Not deleted. Only an admin can delete this.')
  toast.success('Deleted')
  refresh()
}

function stripReadOnly(obj) {
  const { id, created_at, updated_at, author, owner, vet, pets, services, user, payment_items, ...rest } = obj
  return rest
}

// ── ADMIN SERVICES ─────────────────────────────────────────────────
export function AdminServices() {
  const { data: services, loading, refresh } = useAdminServices()
  const [editOpen, setEditOpen] = useState(false)
  const [editing,  setEditing]  = useState(null)
  const [saving,   setSaving]   = useState(false)
  const [catFilter, setCatFilter] = useState('all')

  const filtered  = catFilter === 'all' ? services : services.filter(s => s.category === catFilter)
  const catCounts = services.reduce((acc, s) => { acc[s.category] = (acc[s.category]||0)+1; return acc }, {})

  const openEdit = (svc) => { setEditing({ ...svc }); setEditOpen(true) }
  const openAdd  = () => {
    setEditing({ service_name:'', description:'', price:'', duration_minutes:30, category:'consultation', icon:'🩺', is_active:true })
    setEditOpen(true)
  }

  const handleSave = async () => {
    if (!editing.service_name || !editing.price) { toast.error('Name and price required'); return }
    setSaving(true)
    try {
      // Never include id or generated columns in the payload
      const { id, created_at, ...fields } = editing
      const payload = { ...fields, price: Number(fields.price), duration_minutes: Number(fields.duration_minutes) }

      if (editing.id) {
        const { error } = await supabase.from('services').update(payload).eq('id', editing.id)
        if (!error) { toast.success('Service updated! ✅'); refresh() }
        else toast.error(error.message)
      } else {
        const { error } = await supabase.from('services').insert(payload)
        if (!error) { toast.success('Service added! ✅'); refresh() }
        else toast.error(error.message)
      }
    } catch (e) {
      toast.error(e.message || 'Save failed')
    }
    setSaving(false)
    setEditOpen(false)
  }

  const handleToggle = async (svc) => {
    const { error } = await supabase.from('services').update({ is_active: !svc.is_active }).eq('id', svc.id)
    if (!error) { toast.success(svc.is_active ? 'Service deactivated' : 'Service activated'); refresh() }
    else toast.error(error.message)
  }

  return (
    <AdminLayout title="Services" subtitle={`${services.length} services across ${CATEGORIES.length} categories`}>
      <Catalog loading={loading} addLabel="Add service" onAdd={openAdd} onRefresh={refresh} sorts={['az', 'za', 'low', 'high']}
        items={services.map(s => ({
          id: s.id, title: s.service_name || '', text: s.description, category: s.category, image: s.image_url,
          status: s.is_active ? 'active' : 'hidden', price: Number(s.price) || 0,
          meta: `฿${Number(s.price || 0).toLocaleString()} · ${s.duration_minutes} min`,
          actions: <>
            <button className="btn-ghost" onClick={() => openEdit(s)}>Edit</button>
            <button className="btn-ghost" onClick={() => handleToggle(s)}>{s.is_active ? 'Hide' : 'Show'}</button>
            <button className="btn-danger" onClick={() => remove('services', s, s.service_name, refresh)}>Delete</button>
          </>,
        }))} />

      <Modal size="lg" open={editOpen} onClose={() => setEditOpen(false)} title={editing?.id ? '✏️ Edit Service' : '➕ Add Service'}>
        {editing && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs text-white/40 mb-1.5 block">Service Name *</label>
                <input className="form-input" placeholder="e.g. General Consultation" value={editing.service_name}
                  onChange={e => setEditing(v => ({...v, service_name: e.target.value}))} />
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Price (฿) *</label>
                <input className="form-input" type="number" placeholder="500" value={editing.price}
                  onChange={e => setEditing(v => ({...v, price: e.target.value}))} />
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Duration (min)</label>
                <input className="form-input" type="number" placeholder="30" value={editing.duration_minutes}
                  onChange={e => setEditing(v => ({...v, duration_minutes: e.target.value}))} />
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Category</label>
                <select className="form-select" value={editing.category}
                  onChange={e => setEditing(v => ({...v, category: e.target.value}))}>
                  {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <CoverPicker single label="Service photo" post={editing} onChange={c => setEditing(v => ({ ...v, ...c }))} />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-white/40 mb-1.5 block">Description</label>
                <textarea className="form-textarea" rows={2} placeholder="Brief service description…"
                  value={editing.description || ''} onChange={e => setEditing(v => ({...v, description: e.target.value}))} />
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-1">
              <button className="btn-ghost" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save →'}</button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}

// ── ADMIN BLOG ─────────────────────────────────────────────────────
export function AdminBlog() {
  const { user } = useApp()
  const { data: posts, loading, refresh } = useAdminBlogPosts()
  const [editOpen, setEditOpen] = useState(false)
  const [editing,  setEditing]  = useState(null)
  const [saving,   setSaving]   = useState(false)
  const [filter,   setFilter]   = useState('all')

  const filtered = filter === 'all' ? posts
    : filter === 'published' ? posts.filter(p => p.is_published)
    : posts.filter(p => !p.is_published)

  const openEdit = (post) => { setEditing({ ...post }); setEditOpen(true) }
  const openAdd  = () => {
    setEditing({ title:'', excerpt:'', content:'', category:'', emoji:'📝', is_published: false, read_time:'5 min' })
    setEditOpen(true)
  }

  const handleSave = async () => {
    if (!editing.title) { toast.error('Title required'); return }
    setSaving(true)
    try {
      const slug = editing.slug || editing.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
      // Strip all read-only / joined columns before writing
      const { id, created_at, updated_at, author, author_id, ...fields } = editing
      const payload = {
        ...fields,
        slug,
        author_id: user?.id || null,
        published_at: fields.is_published ? (editing.published_at || new Date().toISOString()) : null,
      }

      let error
      if (editing.id) {
        ({ error } = await supabase.from('blog_posts').update(payload).eq('id', editing.id))
      } else {
        ({ error } = await supabase.from('blog_posts').insert(payload))
      }

      if (!error) {
        toast.success(editing.id ? 'Post updated! ✅' : 'Post created! ✅')
        refresh()
        setEditOpen(false)
      } else {
        toast.error(error.message)
      }
    } catch (e) {
      toast.error(e.message || 'Save failed')
    }
    setSaving(false)
  }

  const togglePublish = async (post) => {
    const { error } = await supabase.from('blog_posts')
      .update({ is_published: !post.is_published, published_at: !post.is_published ? new Date().toISOString() : null })
      .eq('id', post.id)
    if (!error) { toast.success(post.is_published ? 'Post unpublished' : 'Post published! 🎉'); refresh() }
    else toast.error(error.message)
  }

  const fmtDate = (ts) => { try { return new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) } catch { return '—' } }

  return (
    <AdminLayout title="Blog Management" subtitle={`${posts.filter(p=>p.is_published).length} published · ${posts.filter(p=>!p.is_published).length} drafts`}>
      <Catalog loading={loading} addLabel="New post" onAdd={openAdd} onRefresh={refresh} sorts={['newest', 'oldest', 'az', 'za']}
        items={posts.map(p => ({
          id: p.id, title: p.title || '', text: p.excerpt, category: p.category, image: p.cover_url,
          status: p.is_published ? 'published' : 'draft', date: new Date(p.published_at || p.created_at).getTime(),
          meta: new Date(p.published_at || p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
          actions: <>
            <button className="btn-ghost" onClick={() => openEdit(p)}>Edit</button>
            <button className={p.is_published ? 'btn-ghost' : 'btn-primary'} onClick={() => togglePublish(p)}>{p.is_published ? 'Unpublish' : 'Publish'}</button>
            <button className="btn-danger" onClick={() => remove('blog_posts', p, p.title, refresh)}>Delete</button>
          </>,
        }))} />

      <Modal size="lg" open={editOpen} onClose={() => setEditOpen(false)} title={editing?.id ? '✏️ Edit Post' : '📝 New Post'} size="lg">
        {editing && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3">
                <label className="text-xs text-white/40 mb-1.5 block">Title *</label>
                <input className="form-input" placeholder="Article title" value={editing.title}
                  onChange={e => setEditing(v => ({...v, title: e.target.value}))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Category</label>
                <select className="form-select" value={editing.category||''}
                  onChange={e => setEditing(v => ({...v, category: e.target.value}))}>
                  {['','Nutrition','Prevention','Dental','Wellness','Exercise','First Aid','Grooming'].map(c => <option key={c} value={c}>{c||'Select…'}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Read Time</label>
                <input className="form-input" placeholder="5 min" value={editing.read_time||''}
                  onChange={e => setEditing(v => ({...v, read_time: e.target.value}))} />
              </div>
            </div>
            <CoverPicker post={editing} onChange={c => setEditing(v => ({ ...v, ...c }))} />
            <div>
              <label className="text-xs text-white/40 mb-1.5 block">Excerpt / Summary</label>
              <textarea className="form-textarea" rows={2} placeholder="Short summary shown in listing…"
                value={editing.excerpt||''} onChange={e => setEditing(v => ({...v, excerpt: e.target.value}))} />
            </div>
            <div>
              <label className="text-xs text-white/40 mb-1.5 block">Content</label>
              <textarea className="form-textarea" rows={14} placeholder="Full article content (one paragraph per line)…"
                value={editing.content||''} onChange={e => setEditing(v => ({...v, content: e.target.value}))} />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={clsx('w-10 h-5.5 rounded-full relative transition-all', editing.is_published ? 'bg-[#C9A84C]' : 'bg-white/10')}
                style={{ height: 22 }}
                onClick={() => setEditing(v => ({...v, is_published: !v.is_published}))}>
                <div className={clsx('w-4 h-4 rounded-full absolute top-0.5 transition-all', editing.is_published ? 'right-0.5 bg-[#0B1628]' : 'left-0.5 bg-white/40')} />
              </div>
              <span className="text-sm text-white/60">Publish immediately</span>
            </label>
            <div className="flex gap-3 justify-end pt-1">
              <button className="btn-ghost" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Post →'}</button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}

// ── ADMIN SETTINGS ─────────────────────────────────────────────────
export function AdminSettings() {
  return (
    <AdminLayout title="System Settings" subtitle="Configure clinic and system preferences">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-semibold text-white mb-5">Clinic Information</h3>
          <div className="space-y-4">
            {[['Clinic Name','Mingalar Pet Clinic'],['Address','No. 45, Pyay Road, Kamayut Township, Yangon'],['Phone','09-111-22222'],['Emergency Line','09-111-99999'],['Email','info@mingalarpetclinic.com'],['Website','www.mingalarpetclinic.com']].map(([l,v]) => (
              <div key={l}>
                <label className="text-xs text-white/40 mb-1.5 block">{l}</label>
                <input className="form-input" defaultValue={v} />
              </div>
            ))}
            <button className="btn-primary w-full justify-center" onClick={() => toast.success('Settings saved! ✅')}>Save Changes</button>
          </div>
        </Card>
        <div className="space-y-5">
          <Card>
            <h3 className="font-semibold text-white mb-4">Supabase Database</h3>
            <div className="space-y-3 mb-4">
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Connection Status</label>
                <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm">
                  <span className="w-2 h-2 rounded-full bg-[#00e5a0] animate-pulse"/>
                  <span className="text-[#00e5a0] font-medium">Connected</span>
                </div>
              </div>
            </div>
          </Card>
          <Card>
            <h3 className="font-semibold text-white mb-4">Notification Settings</h3>
            <div className="space-y-3">
              {[
                ['Email reminders for vaccinations', true],
                ['SMS appointment confirmations', true],
                ['Admin alerts for new bookings', true],
                ['Daily revenue reports', false],
                ['Weekly analytics digest', false],
              ].map(([label, def]) => (
                <label key={label} className="flex items-center gap-3 cursor-pointer group">
                  <div className={clsx('w-9 rounded-full relative flex-shrink-0 transition-all', def ? 'bg-[rgba(201,168,76,0.3)]' : 'bg-white/10')} style={{ height: 20 }}>
                    <div className={clsx('w-3.5 h-3.5 rounded-full absolute top-[3px] transition-all', def ? 'right-[3px] bg-[#C9A84C]' : 'left-[3px] bg-white/40')} />
                  </div>
                  <span className="text-sm text-white/50 group-hover:text-white/70 transition-colors leading-tight">{label}</span>
                </label>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-semibold text-white mb-4">Operating Hours</h3>
            <div className="space-y-2">
              {[['Monday – Friday','8:00 – 20:00'],['Saturday','8:00 – 18:00'],['Sunday','9:00 – 17:00'],['Emergency','24 / 7']].map(([d,t]) => (
                <div key={d} className="flex items-center justify-between text-sm">
                  <span className="text-white/50">{d}</span>
                  <span className="text-[#C9A84C] font-medium">{t}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  )
}
