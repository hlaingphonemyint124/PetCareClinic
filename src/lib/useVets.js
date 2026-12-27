import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useLive } from './live'

// Active vets from the database. A function exposes public profile fields only.
export function useVets() {
  const [state, setState] = useState({ vets: [], loading: true, error: false })
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('public_vets')
    setState({ vets: data || [], loading: false, error: !!error })
  }, [])
  useEffect(() => { load() }, [load])
  useLive(load)
  return state
}
