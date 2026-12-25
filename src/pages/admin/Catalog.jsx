import { useState } from 'react'
import { LayoutGrid, List, Plus, RefreshCw } from 'lucide-react'

const SORTS = {
  newest: ['Newest first', (a, b) => b.date - a.date],
  oldest: ['Oldest first', (a, b) => a.date - b.date],
  az: ['Name A to Z', (a, b) => a.title.localeCompare(b.title)],
  za: ['Name Z to A', (a, b) => b.title.localeCompare(a.title)],
  low: ['Price low to high', (a, b) => a.price - b.price],
  high: ['Price high to low', (a, b) => b.price - a.price],
}

// Shared admin list: search, filters, sort and grid or list view
export default function Catalog({ items, sorts, loading, addLabel, onAdd, onRefresh }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState(sorts[0])
  const [view, setView] = useState(() => localStorage.getItem('admin-view') || 'grid')
  const pick = v => { setView(v); localStorage.setItem('admin-view', v) }
  const cats = [...new Set(items.map(i => i.category).filter(Boolean))].sort()
  const statuses = [...new Set(items.map(i => i.status))]
  const shown = items
    .filter(i => (cat === 'all' || i.category === cat) && (status === 'all' || i.status === status)
      && i.title.toLowerCase().includes(q.trim().toLowerCase()))
    .sort(SORTS[sort][1])
  const list = view === 'list'
  const select = (label, value, set, options) => (
    <select aria-label={label} className="form-select sm:!w-48 capitalize" value={value} onChange={e => set(e.target.value)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )

  return (
    <>
      <div className="card flex flex-col sm:flex-row flex-wrap gap-3 mb-5" style={{ padding: 12 }}>
        <input className="form-input sm:!w-64" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} />
        {select('Category', cat, setCat, [['all', 'All categories'], ...cats.map(c => [c, c])])}
        {select('Status', status, setStatus, [['all', 'All statuses'], ...statuses.map(s => [s, s])])}
        {select('Sort by', sort, setSort, sorts.map(k => [k, SORTS[k][0]]))}
        <div className="flex gap-2 sm:ml-auto">
          {[['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']].map(([v, Icon, label]) => (
            <button key={v} title={label} aria-label={label} aria-pressed={view === v} onClick={() => pick(v)}
              className={view === v ? 'btn-primary' : 'btn-ghost'}><Icon size={16} /></button>
          ))}
          <button className="btn-ghost" aria-label="Refresh" onClick={onRefresh}><RefreshCw size={16} /></button>
          <button className="btn-primary flex-1 whitespace-nowrap" onClick={onAdd}><Plus size={16} /> {addLabel}</button>
        </div>
      </div>
      <p className="text-xs mb-3 text-white/40">{loading ? 'Loading…' : `Showing ${shown.length} of ${items.length}`}</p>
      {!loading && !shown.length && <p className="card text-center">Nothing matches these filters.</p>}
      <div className={list ? 'flex flex-col gap-3' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4'}>
        {shown.map(i => (
          <div key={i.id} className={`card lift flex gap-4 ${list ? 'flex-col sm:flex-row sm:items-center' : 'flex-col'}`} style={{ padding: 14 }}>
            <img src={i.image || '/cover-fallback.svg'} alt="" loading="lazy"
              className={`rounded-lg object-cover flex-shrink-0 ${list ? 'w-full sm:w-28 h-20' : 'w-full aspect-video'}`} />
            <div className="flex-1 min-w-0">
              <div className="flex gap-2 text-xs mb-1 capitalize">
                <span style={{ color: 'var(--gold)' }}>{i.category}</span>
                <span className="text-white/40">{i.status}</span>
              </div>
              <h3 className="font-semibold text-sm text-white truncate" title={i.title}>{i.title}</h3>
              <p className="text-xs text-white/40 truncate">{i.text}</p>
              <p className="text-sm mt-1" style={{ color: 'var(--gold)' }}>{i.meta}</p>
            </div>
            <div className="flex gap-2 flex-wrap">{i.actions}</div>
          </div>
        ))}
      </div>
    </>
  )
}
