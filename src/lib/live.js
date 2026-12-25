import { useEffect } from 'react'
import { supabase } from './supabase'

// One Supabase Realtime channel for the app; row level security still applies
supabase.channel('db-live')
  .on('postgres_changes', { event: '*', schema: 'public' }, () => window.dispatchEvent(new Event('db-change')))
  .subscribe()

export function useLive(reload, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    let timer
    const run = () => { clearTimeout(timer); timer = setTimeout(reload, 250) }
    window.addEventListener('db-change', run)
    window.addEventListener('focus', run)
    return () => { clearTimeout(timer); window.removeEventListener('db-change', run); window.removeEventListener('focus', run) }
  }, [reload, enabled])
}
