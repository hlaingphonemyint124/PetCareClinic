import { Suspense, useEffect, useRef, useState } from 'react'

// Downloads a section only when the visitor gets close to it
export default function LazySection({ children }) {
  const ref = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '500px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const wait = <div className="max-w-6xl mx-auto px-4 py-16"><div className="card h-64 animate-pulse" /></div>
  return <div ref={ref}>{near ? <Suspense fallback={wait}>{children}</Suspense> : wait}</div>
}
