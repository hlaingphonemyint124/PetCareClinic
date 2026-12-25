import { useState } from 'react'
import toast from 'react-hot-toast'
import { uploadPhoto } from '../../lib/uploadPhoto'
import { photosOf } from '../../lib/photos'

export default function CoverPicker({ post, onChange, single, label = 'Photos (the first one is the cover)' }) {
  const [busy, setBusy] = useState(false)
  const photos = single ? (post.image_url ? [{ url: post.image_url }] : []) : photosOf(post)
  const save = list => onChange(single ? { image_url: list[0]?.url || null }
    : { cover_images: list, cover_url: list[0]?.url || null, cover_layout: list.length ? 'contained' : 'none' })

  const upload = async e => {
    const files = [...e.target.files]
    e.target.value = ''
    setBusy(true)
    const added = []
    for (const file of files) {
      try { added.push({ url: await uploadPhoto(file) }) }
      catch (err) { toast.error(`${file.name}: ${err.message || 'could not be read'}`) }
    }
    setBusy(false)
    if (added.length) save(single ? added : [...photos, ...added])
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-white/40">{label}</p>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {photos.map((p, i) => (
          <div key={p.url + i} className="card space-y-2">
            <img src={p.url} alt="" className="w-full aspect-video object-contain rounded-lg" />
            <button type="button" className="btn-danger w-full" onClick={() => save(photos.filter((_, n) => n !== i))}>Remove photo</button>
          </div>
        ))}
      </div>
      <input type="file" multiple={!single} accept="image/*,.heic,.heif,.tif,.tiff" onChange={upload} disabled={busy} className="form-input" />
      {busy && <p className="text-xs">Uploading…</p>}
    </div>
  )
}
