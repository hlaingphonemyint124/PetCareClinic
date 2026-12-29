import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'

export function AdminMessages() {
  const [rows, setRows] = useState(null)
  const [problem, setProblem] = useState('')
  const [id, setId] = useState(null)
  const [q, setQ] = useState('')
  const [unread, setUnread] = useState(false)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false })
    setProblem(error?.message || '')
    setRows(data || [])
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  const run = async query => {
    const { data, error } = await query.select('id')
    if (error || !data?.length) toast.error(error?.message || 'Nothing was changed.')
    load()
  }
  const table = () => supabase.from('contact_messages')
  const open = m => { setId(m.id); if (!m.is_read) run(table().update({ is_read: true }).eq('id', m.id)) }
  const list = (rows || []).filter(m => (!unread || !m.is_read) && `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase().includes(q.trim().toLowerCase()))
  const current = rows?.find(m => m.id === id)

  return (
    <AdminLayout title="Messages" subtitle="Sent from the Contact Us page">
      {problem && <p className="card mb-4" role="alert">Messages could not load: {problem}. Check that TRUST.sql has run in Supabase.</p>}
      <div className="grid lg:grid-cols-5 gap-4">
        <section className={`lg:col-span-2 space-y-2 ${current ? 'hidden lg:block' : ''}`}>
          <input type="search" className="form-input" placeholder="Search messages" aria-label="Search messages" value={q} onChange={e => setQ(e.target.value)} />
          <div className="flex gap-2">
            <button className={unread ? 'btn-ghost' : 'btn-primary'} onClick={() => setUnread(false)}>All {rows?.length || 0}</button>
            <button className={unread ? 'btn-primary' : 'btn-ghost'} onClick={() => setUnread(true)}>Unread {rows?.filter(m => !m.is_read).length || 0}</button>
          </div>
          {!rows && <p>Loading…</p>}
          {rows && !list.length && <p className="card">No messages here. Send one from the Contact Us page to test.</p>}
          {list.map(m => (
            <button key={m.id} onClick={() => open(m)} className="card lift w-full text-left" style={{ padding: 14, borderColor: m.id === id ? 'var(--gold)' : undefined }}>
              <span className="flex justify-between gap-2 text-sm"><b className="truncate">{!m.is_read && '● '}{m.name}</b><span className="opacity-60 text-xs flex-shrink-0">{new Date(m.created_at).toLocaleDateString('en-GB')}</span></span>
              <span className="block text-xs" style={{ color: 'var(--gold)' }}>{m.subject}</span>
              <span className="block text-xs opacity-60 truncate">{m.message}</span>
            </button>
          ))}
        </section>
        <section className={`lg:col-span-3 ${current ? '' : 'hidden lg:block'}`}>
          {!current ? <p className="card text-center py-16">Select a message to read it.</p> : (
            <article key={current.id} className="card space-y-3 fade-up">
              <button className="btn-ghost lg:!hidden" onClick={() => setId(null)}>← Back</button>
              {[['Your Name', current.name], ['Email', current.email], ['Subject', current.subject]].map(([label, value]) => (
                <label key={label} className="block text-xs">{label}<input readOnly className="form-input mt-1" value={value} /></label>
              ))}
              <div className="text-xs">Message<p className="form-input mt-1 text-sm whitespace-pre-wrap break-words" style={{ minHeight: 140 }}>{current.message}</p></div>
              <p className="text-xs opacity-60">Received {new Date(current.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Yangon' })} (Yangon time)</p>
              <div className="flex flex-wrap gap-2">
                <a className="btn-primary" href={`mailto:${current.email}?subject=${encodeURIComponent('Re: ' + current.subject)}`}>Reply by email</a>
                <button className="btn-ghost" onClick={() => { run(table().update({ is_read: false }).eq('id', current.id)); setId(null) }}>Mark unread</button>
                <button className="btn-danger" onClick={() => { if (window.confirm('Delete this message?')) { run(table().delete().eq('id', current.id)); setId(null) } }}>Delete</button>
              </div>
            </article>
          )}
        </section>
      </div>
    </AdminLayout>
  )
}
