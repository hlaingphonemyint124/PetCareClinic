import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { uploadPhoto } from '../../lib/uploadPhoto'
import { useHero, HERO_DEFAULTS } from '../../lib/useHero'

const FIELDS = [['badge', 'Small badge'], ['line1', 'Headline line 1'], ['line2', 'Headline line 2'], ['highlight', 'Gold highlight'], ['line3', 'Headline line 3']]
const ACCEPT = 'image/*,.heic,.heif,.tif,.tiff'

export function AdminHero() {
  const { slides, loading, reload } = useHero()
  const [list, setList] = useState(null)
  const [at, setAt] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState('')
  // Live updates must not overwrite edits in progress
  useEffect(() => { if (!loading && !dirty) setList(slides) }, [slides, loading, dirty])
  useEffect(() => {
    if (!dirty) return
    const warn = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = fn => { setList(fn); setDirty(true) }
  const index = list ? Math.min(at, list.length - 1) : 0
  const slide = list?.[index]
  const set = patch => change(l => l.map((s, i) => i === index ? { ...s, ...patch } : s))
  const move = step => {
    change(l => { const n = [...l]; [n[index], n[index + step]] = [n[index + step], n[index]]; return n })
    setAt(index + step)
  }
  const remove = () => {
    if (list.length === 1) return toast.error('The homepage needs at least one slide.')
    if (window.confirm(`Delete slide ${index + 1}? It is removed when you save.`)) change(l => l.filter((_, i) => i !== index))
  }

  const upload = async (e, replace) => {
    const files = [...e.target.files]
    e.target.value = ''
    const target = slide
    for (const [n, file] of files.entries()) {
      setBusy(`Uploading ${n + 1} of ${files.length}…`)
      try {
        const image = await uploadPhoto(file)
        change(l => replace ? l.map(s => s.image === target.image ? { ...s, image } : s) : [...l, { ...target, image }])
      } catch (err) { toast.error(`${file.name}: ${err.message || 'could not be read'}`) }
    }
    setBusy('')
  }

  const save = async () => {
    setBusy('Saving…')
    const { error } = await supabase.from('site_hero').upsert({ id: 1, content: { slides: list }, updated_at: new Date().toISOString() })
    if (error) { setBusy(''); return toast.error(/site_hero/.test(error.message) ? 'Run HERO.sql in Supabase first.' : error.message) }
    await reload()
    setDirty(false)
    setBusy('')
    toast.success('Homepage hero updated')
  }

  return (
    <AdminLayout title="Customize Hero" subtitle="Each slide has its own photo and text">
      {!slide ? <p>Loading…</p> : (
        <>
          <div className="card flex flex-wrap items-center gap-2 mb-4 sticky top-0 z-20" style={{ padding: 12 }}>
            <span className="text-xs mr-auto" role="status">{busy || (dirty ? '● Unsaved changes' : '✓ All changes saved')}</span>
            <button type="button" className="btn-ghost" onClick={() => window.confirm('Replace all slides with the originals?') && change(HERO_DEFAULTS)}>Restore defaults</button>
            <button type="button" className="btn-ghost" disabled={!dirty || !!busy} onClick={() => setDirty(false)}>Discard</button>
            <button type="button" className="btn-primary" disabled={!dirty || !!busy} onClick={save}>Save changes</button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3 mb-4" aria-label="Slides">
            {list.map((s, i) => (
              <button type="button" key={s.image + i} onClick={() => setAt(i)} aria-pressed={i === index}
                className="card lift flex-shrink-0 w-44 text-left" style={{ padding: 8, outline: i === index ? '2px solid var(--gold)' : 'none', outlineOffset: -2 }}>
                <img src={s.image} alt="" className="w-full aspect-video object-cover rounded-md mb-2" />
                <span className="block text-xs truncate">{i + 1}. {s.line1 || 'Untitled'}</span>
              </button>
            ))}
            <label className="card lift flex-shrink-0 w-44 grid place-items-center cursor-pointer text-sm">
              + Add slides
              <input type="file" hidden multiple accept={ACCEPT} disabled={!!busy} onChange={e => upload(e)} />
            </label>
          </div>

          <div className="grid gap-4 xl:grid-cols-5">
            <section className="xl:col-span-3 space-y-3">
              <div data-theme="dark" className="relative overflow-hidden rounded-2xl aspect-[4/3] sm:aspect-video bg-black">
                <img src={slide.image} alt="Slide preview" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(5,10,20,.9), rgba(5,10,20,.35))' }} />
                <div className="relative h-full flex flex-col justify-center p-4 sm:p-8 max-w-md text-white">
                  <p className="text-xs mb-2" style={{ color: '#C9A84C' }}>{slide.badge}</p>
                  <p className="font-display text-xl sm:text-3xl leading-tight">
                    {slide.line1}<br />{slide.line2}<br /><em style={{ color: '#C9A84C' }}>{slide.highlight}</em><br />{slide.line3}
                  </p>
                  <p className="text-xs mt-3 line-clamp-3 opacity-75">{slide.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="btn-ghost cursor-pointer">Replace photo
                  <input type="file" hidden accept={ACCEPT} disabled={!!busy} onChange={e => upload(e, true)} />
                </label>
                <button type="button" className="btn-ghost" disabled={!index || !!busy} onClick={() => move(-1)}>← Move earlier</button>
                <button type="button" className="btn-ghost" disabled={index === list.length - 1 || !!busy} onClick={() => move(1)}>Move later →</button>
                <button type="button" className="btn-danger sm:ml-auto" disabled={!!busy} onClick={remove}>Delete slide</button>
              </div>
            </section>

            <section className="card xl:col-span-2 space-y-3">
              <h2 className="font-semibold">Text for slide {index + 1}</h2>
              {FIELDS.map(([key, label]) => (
                <label key={key} className="block text-xs">{label}
                  <input className="form-input mt-1" maxLength={60} value={slide[key]} onChange={e => set({ [key]: e.target.value })} />
                </label>
              ))}
              <label className="block text-xs">Description <span className="opacity-60">({slide.description.length}/220)</span>
                <textarea className="form-textarea mt-1" rows={4} maxLength={220} value={slide.description} onChange={e => set({ description: e.target.value })} />
              </label>
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  )
}
