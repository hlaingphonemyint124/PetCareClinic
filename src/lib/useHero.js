import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useLive } from './live'

const TEXT = {
  badge: "Yangon's Premier Pet Clinic",
  line1: 'Your Pet', line2: 'Deserves', highlight: 'Exceptional', line3: 'Care & Love',
  description: 'Trusted by 3,200+ Yangon families. From routine wellness to complex surgeries — every paw, whisker, and feather matters deeply to us.',
}
const IMAGES = ['https://images.unsplash.com/photo-1587300003388-59208cc962cb?q=80&w=1800&fit=crop', 'https://images.unsplash.com/photo-1548767797-d8c844163c4a?q=80&w=1800&fit=crop', 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?q=80&w=1800&fit=crop', 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=1800&fit=crop']
export const HERO_DEFAULTS = IMAGES.map(image => ({ ...TEXT, image }))

// Each slide has its own photo and text. Older saves shared one text across all photos.
const toSlides = c => {
  if (c?.slides?.length) return c.slides
  if (!c) return HERO_DEFAULTS
  const { images = IMAGES, ...text } = c
  return (images.length ? images : IMAGES).map(image => ({ ...TEXT, ...text, image }))
}

export function useHero() {
  const [state, setState] = useState({ slides: HERO_DEFAULTS, loading: true })
  const reload = useCallback(async () => {
    const { data } = await supabase.from('site_hero').select('content').eq('id', 1).maybeSingle()
    setState({ slides: toSlides(data?.content), loading: false })
  }, [])
  useEffect(() => { reload() }, [reload])
  useLive(reload)
  return { ...state, reload }
}
