import { useEffect, useState } from 'react'

// Counts up to the number inside a value such as "฿12,500"; other text is shown as is
export default function CountUp({ value }) {
  const match = String(value ?? '').match(/^(\D*)(\d[\d,]*)(\D*)$/)
  const end = match ? Number(match[2].replace(/,/g, '')) : null
  const [n, setN] = useState(0)
  useEffect(() => {
    if (end == null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(end)
    let frame, start
    const step = t => {
      start ??= t
      const p = Math.min(1, (t - start) / 700)
      setN(Math.round(end * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [end])
  return match ? <>{match[1]}{n.toLocaleString()}{match[3]}</> : value ?? null
}
