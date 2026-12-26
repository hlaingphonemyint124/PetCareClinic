import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { uploadPhoto } from '../../lib/uploadPhoto'
import { useHero, HERO_DEFAULTS } from '../../lib/useHero'

const FIELDS = [['badge', 'Small badge'], ['line1', 'Headline line 1'], ['line2', 'Headline line 2'], ['highlight', 'Gold highlight word'], ['line3', 'Headline line 3']]

export function AdminHero() {
  const { hero, loading } = useHero()
  const [form, setForm] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState('')
  const [url, setUrl] = useState('')
  // Live updates must not overwrite text that is still being edited
  useEffect(() => { if (!loading && !dirty) setForm(hero) }, [hero, loading, dirty])
  const set = patch => { setForm(f => ({ ...f, ...patch })); setDirty(true) }
  const setImages = fn => { setForm(f => ({ ...f, images: fn(f.images) })); setDirty(true) }

  const upload = async (e, replaceAt) => {
    const files = [...e.target.files]
    e.target.value = ''
    setBusy('Uploading…')
    for (const file of files) {
      try {
        const link = await uploadPhoto(file)
        setImages(list => replaceAt == null ? [...list, link] : list.map((u, i) => i === replaceAt ? link : u))
      } catch (err) { toast.error(`${file.name}: ${err.message || 'could not be read'}`) }
    }
    setBusy('')
  }
  const move = (i, step) => setImages(list => {
    const next = [...list]
    ;[next[i], next[i + step]] = [next[i + step], next[i]]
    return next
  })
  const save = async () => {
    setBusy('Saving…')
    const { error } = await supabase.from('site_hero').upsert({ id: 1, content: form, updated_at: new Date().toISOString() })
    setBusy('')
    if (error) return toast.error(/site_hero/.test(error.message) ? 'Run HERO.sql in Supabase first.' : error.message)
    setDirty(false)
    toast.success('Homepage hero updated')
  }

  return (
    <AdminLayout title="Customize Hero" subtitle="Homepage banner photos and text">
      {!form ? <p>Loading…</p> : (
        <div className="grid gap-5 xl:grid-cols-2">
          <section className="card space-y-4">
            <h2 className="font-semibold">Text</h2>
            {FIELDS.map(([key, label]) => (
              <label key={key} className="block text-xs">{label}
                <input className="form-input mt-1" value={form[key]} onChange={e => set({ [key]: e.target.value })} />
              </label>
            ))}
            <label className="block text-xs">Description
              <textarea className="form-textarea mt-1" rows={4} value={form.description} onChange={e => set({ description: e.target.value })} />
            </label>
          </section>
          <section className="card space-y-4">
            <h2 className="font-semibold">Background photos ({form.images.length})</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {form.images.map((src, i) => (
                <div key={src + i} className="space-y-2">
                  <img src={src} alt={`Slide ${i + 1}`} className="w-full aspect-video object-cover rounded-lg" />
                  <div className="flex gap-1">
                    <button type="button" className="btn-ghost" aria-label="Move earlier" disabled={!i} onClick={() => move(i, -1)}>←</button>
                    <button type="button" className="btn-ghost" aria-label="Move later" disabled={i === form.images.length - 1} onClick={() => move(i, 1)}>→</button>
                    <label className="btn-ghost cursor-pointer">Replace
                      <input type="file" hidden accept="image/*,.heic,.heif,.tif,.tiff" disabled={!!busy} onChange={e => upload(e, i)} />
                    </label>
                    <button type="button" className="btn-danger" onClick={() => setImages(list => list.filter((_, n) => n !== i))}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
            <label className="block text-xs">Add photos
              <input type="file" multiple className="form-input mt-1" accept="image/*,.heic,.heif,.tif,.tiff" disabled={!!busy} onChange={e => upload(e)} />
            </label>
            <div className="flex gap-2">
              <input className="form-input" placeholder="Or paste an image URL" value={url} onChange={e => setUrl(e.target.value)} />
              <button type="button" className="btn-ghost" disabled={!url.trim()} onClick={() => { setImages(l => [...l, url.trim()]); setUrl('') }}>Add</button>
            </div>
          </section>
          <div className="xl:col-span-2 flex flex-wrap items-center justify-end gap-3">
            <span className="text-xs mr-auto">{busy || (dirty ? 'You have unsaved changes' : 'All changes saved')}</span>
            <button type="button" className="btn-ghost" onClick={() => { setForm(HERO_DEFAULTS); setDirty(true) }}>Restore defaults</button>
            <button type="button" className="btn-ghost" disabled={!dirty || !!busy} onClick={() => setDirty(false)}>Discard</button>
            <button type="button" className="btn-primary" disabled={!dirty || !!busy} onClick={save}>Save changes</button>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
