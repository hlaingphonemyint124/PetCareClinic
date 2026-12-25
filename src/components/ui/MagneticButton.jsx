import { useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'

// MagneticButton — only active on devices with a fine pointer (mouse/trackpad).
// On touch screens it renders as a plain wrapper with no hover physics,
// which improves tap responsiveness and avoids layout thrashing.
export function MagneticButton({
  children,
  className = '',
  style = {},
  onClick,
  strength = 0.35,
  as: Tag = 'button',
  ...props
}) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [isFinePinter, setIsFinePointer] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    setIsFinePointer(mq.matches)
    const handler = (e) => setIsFinePointer(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const handleMouseMove = (e) => {
    if (!isFinePinter) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const cx = rect.left + rect.width  / 2
    const cy = rect.top  + rect.height / 2
    setPos({
      x: (e.clientX - cx) * strength,
      y: (e.clientY - cy) * strength,
    })
  }

  const handleMouseLeave = () => setPos({ x: 0, y: 0 })

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 200, damping: 18, mass: 0.15 }}
      className="inline-flex"
    >
      <Tag className={className} style={style} onClick={onClick} {...props}>
        {children}
      </Tag>
    </motion.div>
  )
}
