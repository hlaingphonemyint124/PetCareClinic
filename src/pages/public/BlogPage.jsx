import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/layout/Navbar'
import { Footer } from '../../components/public/page-sections'
import { usePosts } from '../../lib/usePosts'

export function BlogPage() {
  const [cat, setCat] = useState('All')
  const { posts, loading, error } = usePosts()
  const cats = ['All', ...new Set(posts.map(p => p.category))]
  const shown = posts.filter(p => cat === 'All' || p.category === cat)
  const note = loading ? 'Loading articles…' : error ? 'Articles could not load. Please refresh the page.' : !shown.length ? 'No articles published yet.' : null

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="pt-28 pb-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <h1 className="font-display text-4xl sm:text-5xl text-center mb-8">Pet care blog</h1>
        <div className="flex gap-2 flex-wrap justify-center mb-8">
          {cats.map(c => (
            <button key={c} onClick={() => setCat(c)} className={c === cat ? 'btn-primary' : 'btn-ghost'}>{c}</button>
          ))}
        </div>
        {note && <p className="text-center" style={{ color: 'var(--text-muted)' }}>{note}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((p, i) => (
            <Link key={p.id} to={`/blog/${p.id}`} className="card lift fade-up block" style={{ animationDelay: `${i * 60}ms` }}>
              <img src={p.cover || '/cover-fallback.svg'} alt="" loading="lazy" className="w-full h-40 object-cover rounded-lg mb-4" />
              <p className="text-xs mb-2" style={{ color: 'var(--gold)' }}>{p.category}</p>
              <h2 className="font-semibold leading-snug mb-2">{p.title}</h2>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>{p.excerpt}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{p.date}, {p.readTime} read</p>
            </Link>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  )
}
