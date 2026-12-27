import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AdminLayout } from './AdminLayout'
import { supabase } from '../../lib/supabase'
import { useLive } from '../../lib/live'

function useRows(query) {
  const [rows, setRows] = useState([])
  const load = useCallback(async () => {
    const { data, error } = await query()
    if (error) toast.error(error.message)
    setRows(data || [])
  }, [query])
  useEffect(() => { load() }, [load])
  useLive(load)
  return [rows, load]
}
const messages = () => supabase.from('contact_messages').select('*').order('created_at', { ascending: false })
const check = ({ data, error }, ok) => error || !data?.length ? toast.error(error?.message || 'Nothing was changed.') : (toast.success(ok), true)

export function AdminMessages() {
  const [rows, load] = useRows(messages)
  const run = async (q, ok) => { if (check(await q.select('id'), ok)) load() }
  const table = () => supabase.from('contact_messages')
  return (
    <AdminLayout title="Messages" subtitle={`${rows.filter(m => !m.is_read).length} unread`}>
      {!rows.length && <p className="card">No messages yet.</p>}
      <div className="space-y-3">
        {rows.map(m => (
          <article key={m.id} className="card fade-up" style={{ borderLeft: m.is_read ? undefined : '3px solid var(--gold)' }}>
            <h2 className="font-semibold">{m.subject} · {m.name}</h2>
            <p className="text-xs mb-2 opacity-60">{m.email} · {new Date(m.created_at).toLocaleString('en-GB')}</p>
            <p className="text-sm whitespace-pre-wrap break-words mb-3">{m.message}</p>
            <div className="flex flex-wrap gap-2">
              <a className="btn-primary" href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`}>Reply</a>
              <button className="btn-ghost" onClick={() => run(table().update({ is_read: !m.is_read }).eq('id', m.id), 'Updated')}>Mark {m.is_read ? 'unread' : 'read'}</button>
              <button className="btn-danger" onClick={() => window.confirm('Delete this message?') && run(table().delete().eq('id', m.id), 'Deleted')}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  )
}

