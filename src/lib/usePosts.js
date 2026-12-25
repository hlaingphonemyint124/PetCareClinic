import { photosOf } from './photos'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useLive } from './live'

const toPost = p => ({
  id: p.id, title: p.title, excerpt: p.excerpt, content: p.content,
  category: p.category || 'General', emoji: p.emoji || '📝',
  readTime: p.read_time || '5 min', author: 'Mingalar Clinic', published: true, photos: photosOf(p), cover: photosOf(p)[0]?.url, layout: p.cover_layout || 'full',
  date: new Date(p.published_at || p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
})

// Published posts from Supabase, the same table the admin editor writes to
export function usePosts() {
  const [state, setState] = useState({ posts: [], loading: true, error: false })
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('blog_posts').select('*')
      .eq('is_published', true).order('published_at', { ascending: false })
    setState({ posts: (data || []).map(toPost), loading: false, error: !!error })
  }, [])
  useEffect(() => {
    load()
  }, [load])
  useLive(load)
  return state
}
