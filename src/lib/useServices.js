import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useLive } from './live'

// Active services exactly as the admin manages them
export function useServices() {
  const [state, setState] = useState({ services: [], loading: true })
  const load = useCallback(async () => {
    const { data } = await supabase.from('services').select('*').eq('is_active', true).order('category').order('service_name')
    setState({ loading: false, services: (data || []).map(s => ({
      id: s.id, name: s.service_name, desc: s.description, price: Number(s.price) || 0,
      duration: `${s.duration_minutes} min`, category: s.category, image: s.image_url || '/cover-fallback.svg',
    })) })
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  return state
}
