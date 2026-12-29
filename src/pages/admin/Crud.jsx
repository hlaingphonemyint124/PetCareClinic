import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'
import { parseCsv, downloadCsv } from '../../lib/csv'

const PAGE = 15
const local = iso => iso ? new Date(new Date(iso).getTime() + 6.5 * 3600e3).toISOString().slice(0, 16) : ''

export default function Crud({ title, noun, table, where = {}, fields, filter, csv, prepare = v => v, rowAction, Layout = AdminLayout, order = 'created_at' }) {
  const [rows, setRows] = useState(null)
  const [refs, setRefs] = useState({})
  const [q, setQ] = useState('')
  const [pick, setPick] = useState('')
  const [sort, setSort] = useState({ key: order, dir: -1 })
  const [page, setPage] = useState(0)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await Object.entries(where).reduce((query, [k, v]) => query.eq(k, v), supabase.from(table).select('*'))
    if (error) toast.error(error.message)
    setRows((data || []).map(r => ({ ...r, ...Object.fromEntries(fields.filter(x => x.read).map(x => [x.key, x.read(r[x.key])])) })))
    const found = {}
    await Promise.all(fields.filter(f => f.ref).map(async f => {
      const { data: list } = await supabase.from(f.ref.table).select('*').order(f.ref.label)
      found[f.key] = (list || []).filter(f.ref.only || (() => true)).map(r => [String(r.id), r[f.ref.label], r[f.ref.match || f.ref.label]])
    }))
    setRefs(found)
  }, [table]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load])
  useLive(load)
  useEffect(() => {
    const esc = e => e.key === 'Escape' && setForm(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  const show = (row, f) => {
    const v = row[f.key]
    if (f.ref) return refs[f.key]?.find(o => o[0] === String(v))?.[1] || '—'
    if (v == null || v === '') return '—'
    if (f.type === 'checkbox') return v ? 'Yes' : 'No'
    if (f.type === 'datetime') return local(v).replace('T', ' ')
    if (f.type === 'number') return Number(v).toLocaleString()
    return String(v)
  }
  const options = f => f.ref ? refs[f.key] || [] : f.options.map(o => [o, o.replace('_', ' ')])
  const listed = fields.filter(f => f.list)
  const chosen = fields.find(f => f.key === filter)
  const found = (rows || [])
    .filter(r => (!pick || String(r[filter]) === pick) && listed.map(f => show(r, f)).join(' ').toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort.dir * String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), undefined, { numeric: true }))
  const pages = Math.max(1, Math.ceil(found.length / PAGE))
  const at = Math.min(page, pages - 1)

  const toRow = values => prepare({ ...where, ...Object.fromEntries(fields.map(f => {
    let v = values[f.key]
    if (f.type === 'checkbox') return [f.key, v !== false && !/^(false|no|0)$/i.test(v)]
    if (v === '' || v == null) return [f.key, f.fallback ?? null]
    if (f.type === 'number') v = Number(v)
    if (f.type === 'datetime') v = new Date(`${String(v).replace(' ', 'T').slice(0, 16)}:00+06:30`).toISOString()
    return [f.key, f.write ? f.write(v) : v]
  })) })

  const save = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      const values = toRow(form)
      const query = form.id ? supabase.from(table).update(values).eq('id', form.id) : supabase.from(table).insert(values)
      const { data, error } = await query.select('id')
      if (error || !data?.length) throw new Error(error?.message || 'Nothing was changed.')
      toast.success('Saved')
      setForm(null)
      load()
    } catch (err) { toast.error(err.message) }
    setBusy(false)
  }
  const remove = async r => {
    const { data: me } = await supabase.auth.getUser()
    if (table === 'users' && me.user?.id === r.id) return toast.error('You cannot delete your own account.')
    if (!window.confirm(`Delete this ${noun}? Linked records may be removed too. This cannot be undone.`)) return
    const { data, error } = await supabase.from(table).delete().eq('id', r.id).select('id')
    if (error || !data?.length) return toast.error(error?.message || 'Not deleted.')
    toast.success('Deleted')
    load()
  }

  // CSV columns use readable names; linked records are matched by email
  const head = fields.map(f => f.csv || f.key)
  const exportRows = list => list.map(r => fields.map(f => f.ref ? refs[f.key]?.find(o => o[0] === String(r[f.key]))?.[2] : f.type === 'datetime' ? local(r[f.key]) : r[f.key]))
  const importFile = async e => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const lines = parseCsv(await file.text())
      if (!lines.length) throw new Error('The file has no data rows.')
      const missing = fields.filter(f => f.required && !((f.csv || f.key) in lines[0])).map(f => f.csv || f.key)
      if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`)
      const values = lines.map((line, i) => {
        const row = {}
        for (const f of fields) {
          let v = line[f.csv || f.key] ?? ''
          const fail = why => { throw new Error(`Row ${i + 2}, ${f.csv || f.key}: ${why}`) }
          if (f.required && !v) fail('is required')
          if (v && f.ref) v = refs[f.key]?.find(o => String(o[2]).toLowerCase() === v.toLowerCase())?.[0] || fail('not found')
          if (v && f.options && !f.options.includes(v)) fail(`use one of ${f.options.join(', ')}`)
          if (v && f.type === 'number' && !Number.isFinite(Number(v))) fail('must be a number')
          row[f.key] = v
        }
        return toRow(row)
      })
      if (!window.confirm(`Import ${values.length} rows? Rows with an existing ${csv} are updated.`)) return
      const { error } = await supabase.from(table).upsert(values, { onConflict: csv })
      if (error) throw error
      toast.success(`${values.length} rows imported`)
      load()
    } catch (err) { toast.error(err.message) }
  }

  return (
    <Layout title={title} subtitle={rows ? `${rows.length} records` : 'Loading…'}>
      <div className="card flex flex-wrap gap-2 mb-4" style={{ padding: 12 }}>
        <input type="search" className="form-input sm:!w-64" placeholder="Search" aria-label="Search" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} />
        {chosen && (
          <select className="form-select sm:!w-48" aria-label={chosen.label} value={pick} onChange={e => { setPick(e.target.value); setPage(0) }}>
            <option value="">All: {chosen.label.toLowerCase()}</option>
            {options(chosen).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {csv && <>
            <label className="btn-ghost cursor-pointer">Import CSV<input type="file" accept=".csv,text/csv" hidden onChange={importFile} /></label>
            <button className="btn-ghost" onClick={() => downloadCsv(`${noun}-template.csv`, head, [fields.map(f => f.sample ?? '')])}>CSV structure</button>
          </>}
          <button className="btn-ghost" onClick={() => downloadCsv(`${title.toLowerCase()}.csv`, head, exportRows(found))}>Export</button>
          <button className="btn-primary" onClick={() => setForm(Object.fromEntries(fields.map(f => [f.key, f.start ?? ''])))}>+ Add {noun}</button>
        </div>
      </div>

      <div className="card overflow-x-auto" style={{ padding: 0 }}>
        <table className="w-full text-sm">
          <thead>
            <tr>
              {listed.map(f => (
                <th key={f.key} className="text-left p-3 whitespace-nowrap">
                  <button className="font-semibold" onClick={() => setSort({ key: f.key, dir: sort.key === f.key ? -sort.dir : 1 })}>{f.label}{sort.key === f.key && (sort.dir > 0 ? ' ↑' : ' ↓')}</button>
                </th>
              ))}
              {table === 'payments' && <th className="text-left p-3">Total (฿)</th>}
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {found.slice(at * PAGE, (at + 1) * PAGE).map(r => (
              <tr key={r.id} className="border-t border-white/5 header-item">
                {listed.map(f => <td key={f.key} className="p-3 capitalize-first">{show(r, f)}</td>)}
                {table === 'payments' && <td className="p-3 font-semibold">{Number(r.total_amount).toLocaleString()}</td>}
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    {rowAction && <button className="btn-ghost !px-3" onClick={() => rowAction[1](r, Object.fromEntries(listed.map(f => [f.label, show(r, f)])))}>{rowAction[0]}</button>}
                    <button className="btn-ghost !px-3" onClick={() => setForm({ ...r, ...Object.fromEntries(fields.map(f => [f.key, f.type === 'datetime' ? local(r[f.key]) : r[f.key] ?? ''])) })}>Edit</button>
                    <button className="btn-danger !px-3" onClick={() => remove(r)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && !found.length && <p className="p-6 text-center">No records match.</p>}
      </div>
      <div className="flex justify-between items-center gap-3 mt-3 text-sm">
        <button className="btn-ghost" disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
        <span>Page {at + 1} of {pages}</span>
        <button className="btn-ghost" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
      </div>

      {form && (
        <div className="modal-backdrop">
          <form onSubmit={save} role="dialog" aria-modal="true" className="modal-box p-5">
            <h2 className="font-display text-2xl mb-4">{form.id ? 'Edit' : 'Add'} {noun}</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {fields.map(f => {
                const props = { value: form[f.key] ?? '', required: f.required, onChange: e => setForm({ ...form, [f.key]: e.target.value }) }
                return (
                  <label key={f.key} className="block text-xs">{f.label}{f.required && ' *'}
                    {f.type === 'checkbox'
                      ? <input type="checkbox" className="block mt-2" checked={form[f.key] !== false} onChange={e => setForm({ ...form, [f.key]: e.target.checked })} />
                      : f.options || f.ref
                        ? <select className="form-select mt-1" {...props}><option value="">Choose…</option>{options(f).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                        : <input className="form-input mt-1" type={{ datetime: 'datetime-local' }[f.type] || f.type || 'text'} step={f.type === 'number' ? '0.01' : undefined} min={f.type === 'number' ? 0 : undefined} {...props} />}
                  </label>
                )
              })}
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  )
}
