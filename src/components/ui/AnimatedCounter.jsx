import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'

export function AnimatedCounter({ value, suffix = '', prefix = '', duration = 1800, className = '' }) {
  const ref    = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [display, setDisplay] = useState('0')

  // Parse the value — handle "3,200+", "98%", "15+"
  const numStr   = String(value).replace(/[^0-9.]/g, '')
  const numVal   = parseFloat(numStr) || 0
  const trailing = String(value).replace(/^[\d.,]+/, '') // e.g. "+"

  useEffect(() => {
    if (!inView) return
    const start = performance.now()
    const tick  = (now) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      // Ease out expo
      const eased = 1 - Math.pow(2, -10 * progress)
      const current = Math.round(eased * numVal)
      setDisplay(numVal >= 1000 ? current.toLocaleString() : String(current))
      if (progress < 1) requestAnimationFrame(tick)
      else setDisplay(numVal >= 1000 ? numVal.toLocaleString() : String(numVal))
    }
    requestAnimationFrame(tick)
  }, [inView, numVal, duration])

  return (
    <span ref={ref} className={className}>
      {prefix}{display}{trailing}{suffix}
    </span>
  )
}
