import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Edit2, Download, RefreshCw } from 'lucide-react'
import { DashLayout } from './DashLayout'
import { Modal, StatusBadge, ProgressBar, SectionHeader } from '../../components/shared/UI'
import { useApp } from '../../lib/AppContext'
import { useOwnerPets, addPet, updatePet } from '../../lib/useRealData'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const SPECIES_EMOJI = { Dog:'🐕', Cat:'🐈', Rabbit:'🐇', Bird:'🦜', Other:'🐾' }
const EMPTY_FORM = { pet_name:'', species:'Dog', breed:'', gender:'Male', birth_date:'', weight:'', allergies:'', notes:'' }

export function OwnerPets() {
  const { user } = useApp()
  const { data: pets, loading, refresh } = useOwnerPets(user?.id)
  const [modalOpen, setModalOpen] = useState(false)
  const [selected, setSelected]   = useState(null)
  const [form, setForm]           = useState(EMPTY_FORM)
  const [saving, setSaving]       = useState(false)

  const openAdd  = () => { setSelected(null); setForm(EMPTY_FORM); setModalOpen(true) }
  const openEdit = (p)  => {
    setSelected(p)
    setForm({
      pet_name:   p.pet_name   || '',
      species:    p.species    || 'Dog',
      breed:      p.breed      || '',
      gender:     p.gender     || 'Male',
      birth_date: p.birth_date || '',
      weight:     p.weight     || '',
      allergies:  p.allergies  || '',
      notes:      p.notes      || '',
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.pet_name || !form.species) { toast.error('Pet name and species are required'); return }
    setSaving(true)
    const payload = {
      ...form,
      owner_id:  user.id,
      weight:    form.weight ? Number(form.weight) : null,
      is_active: true,
    }
    const result = selected
      ? await updatePet(selected.id, payload)
      : await addPet(payload)

    setSaving(false)
    if (result.success) {
      toast.success(selected ? `${form.pet_name} updated! 🐾` : `${form.pet_name} added! 🐾`)
      refresh()
      setModalOpen(false)
    } else {
      toast.error(result.error || 'Save failed')
    }
  }

  return (
    <DashLayout title="Pet Profiles">
      <SectionHeader title="My Pets" subtitle={`${pets.length} registered pet${pets.length !== 1 ? 's' : ''}`}
        action={
          <div className="flex gap-2">
            <button className="btn-ghost text-sm py-2.5" onClick={refresh}><RefreshCw size={14}/></button>
            <button className="btn-primary text-sm py-2.5" onClick={openAdd}><Plus size={14}/> Add Pet</button>
          </div>
        } />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0,1,2].map(i => <div key={i} className="glass rounded-2xl h-80 animate-pulse"/>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pets.map((p, i) => {
            const health = p.health || 85
            const emoji  = SPECIES_EMOJI[p.species] || '🐾'
            return (
              <motion.div key={p.id}
                className="rounded-2xl overflow-hidden group cursor-pointer transition-all duration-300"
                style={{ background:'rgba(var(--card-rgb),0.8)', border:'1px solid rgba(255,255,255,0.06)' }}
                initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.1 }}
                whileHover={{ y:-6, boxShadow:'0 20px 60px rgba(0,0,0,0.4)', borderColor:'rgba(255,255,255,0.12)' }}>
                <div className="h-40 flex items-center justify-center text-7xl relative overflow-hidden"
                  style={{ background:'linear-gradient(135deg, rgba(201,168,76,0.08), rgba(0,0,0,0))' }}>
                  <span className="group-hover:scale-110 transition-transform duration-500">{emoji}</span>
                  <div className="absolute top-3 right-3"><StatusBadge status={p.is_active ? 'active' : 'inactive'} /></div>
                </div>
                <div className="p-5">
                  <div className="font-display text-lg text-white mb-0.5">{p.pet_name}</div>
                  <div className="text-white/30 text-xs mb-4">{p.breed || p.species} · {p.gender || ''}{p.weight ? ` · ${p.weight} kg` : ''}</div>
                  <div className="grid grid-cols-2 gap-2 text-xs mb-4">
                    <div className="rounded-lg p-2.5 text-center" style={{background:'rgba(255,255,255,0.03)'}}>
                      <div className="text-white/20 mb-0.5">Weight</div>
                      <div className="text-white font-semibold">{p.weight ? `${p.weight} kg` : '—'}</div>
                    </div>
                    <div className="rounded-lg p-2.5 text-center" style={{background:'rgba(255,255,255,0.03)'}}>
                      <div className="text-white/20 mb-0.5">Species</div>
                      <div className="text-white font-semibold">{p.species}</div>
                    </div>
                  </div>
                  {p.allergies && (
                    <div className="mb-3 rounded-lg px-3 py-2 text-xs" style={{background:'rgba(255,77,109,0.06)',border:'1px solid rgba(255,77,109,0.12)'}}>
                      <span className="text-red/60">⚠ Allergies: </span>
                      <span className="text-white/50">{p.allergies}</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button className="flex-1 rounded-xl py-2.5 text-xs font-medium text-white/40 hover:text-white transition-all"
                      style={{border:'1px solid rgba(255,255,255,0.07)'}}
                      onClick={() => openEdit(p)}>
                      <Edit2 size={11} className="inline mr-1.5"/>Edit
                    </button>
                    <button className="rounded-xl px-3 py-2.5 text-xs transition-all"
                      style={{background:'rgba(201,168,76,0.08)',border:'1px solid rgba(201,168,76,0.15)',color:'#C9A84C'}}
                      onClick={() => toast.success(`${p.pet_name}'s info exported!`)}>
                      <Download size={11}/>
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}

          <motion.button
            className="rounded-2xl flex flex-col items-center justify-center min-h-[320px] transition-all duration-300 group"
            style={{ border:'1.5px dashed rgba(255,255,255,0.08)' }}
            initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:pets.length*0.1 }}
            whileHover={{ borderColor:'rgba(201,168,76,0.3)', background:'rgba(201,168,76,0.03)' }}
            onClick={openAdd}>
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">➕</div>
            <div className="text-white/25 text-sm group-hover:text-[#C9A84C] transition-colors">Add New Pet</div>
          </motion.button>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={selected ? `✏️ Edit ${selected.pet_name}` : '🐾 Add New Pet'} size="lg">
        <div className="grid grid-cols-2 gap-4">
          {[
            ['Pet Name *', 'pet_name', 'text', 'e.g. Buddy'],
            ['Breed', 'breed', 'text', 'e.g. Golden Retriever'],
            ['Date of Birth', 'birth_date', 'date', ''],
            ['Weight (kg)', 'weight', 'number', 'e.g. 5.2'],
          ].map(([l, k, t, p]) => (
            <div key={k}>
              <label className="text-xs text-white/40 mb-1.5 block font-medium">{l}</label>
              <input className="form-input" type={t} placeholder={p}
                value={form[k]} onChange={e => setForm(f => ({...f, [k]: e.target.value}))} />
            </div>
          ))}
          <div>
            <label className="text-xs text-white/40 mb-1.5 block font-medium">Species *</label>
            <select className="form-select" value={form.species} onChange={e => setForm(f => ({...f, species: e.target.value}))}>
              {['Dog','Cat','Rabbit','Bird','Other'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-white/40 mb-1.5 block font-medium">Gender</label>
            <select className="form-select" value={form.gender} onChange={e => setForm(f => ({...f, gender: e.target.value}))}>
              {['Male','Female'].map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4">
          <label className="text-xs text-white/40 mb-1.5 block font-medium">Known Allergies</label>
          <input className="form-input" placeholder="e.g. Chicken protein, Penicillin — or 'None known'"
            value={form.allergies} onChange={e => setForm(f => ({...f, allergies: e.target.value}))} />
        </div>
        <div className="mt-4">
          <label className="text-xs text-white/40 mb-1.5 block font-medium">Medical Notes</label>
          <textarea className="form-textarea" rows={3} placeholder="Pre-existing conditions, ongoing medications..."
            value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : selected ? 'Save Changes' : 'Add Pet 🐾'}
          </button>
        </div>
      </Modal>
    </DashLayout>
  )
}
