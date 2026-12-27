import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Calendar, Phone } from 'lucide-react'

export default function Extras() {
  const { pathname } = useLocation()
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  const publicPage = !/^\/(dashboard|login|register|booking)/.test(pathname)
  return (
    <>
      {!online && <div role="alert" className="offline-bar">You are offline. Changes will not be saved.</div>}
      {publicPage && (
        <nav className="quick-bar" aria-label="Quick actions">
          <a href="tel:0911122222" className="btn-ghost"><Phone size={16} /> Call</a>
          <Link to="/booking" className="btn-primary"><Calendar size={16} /> Book</Link>
        </nav>
      )}
    </>
  )
}
