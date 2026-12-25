import { useRef, useState } from 'react'
import { motion } from 'framer-motion'

export function TiltCard({ children, className = '', style = {}, maxTilt = 8, scale = 1.02, glare = true }) {
  const ref = useRef(null)
  const [tilt, setTilt] = useState({ x: 0, y: 0, glareX: 50, glareY: 50 })
  const [hovered, setHovered] = useState(false)

  const handleMouseMove = (e) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const cx = (e.clientX - rect.left) / rect.width  - 0.5 // -0.5 to 0.5
    const cy = (e.clientY - rect.top)  / rect.height - 0.5
    setTilt({
      x: -cy * maxTilt,
      y:  cx * maxTilt,
      glareX: (cx + 0.5) * 100,
      glareY: (cy + 0.5) * 100,
    })
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setTilt({ x: 0, y: 0, glareX: 50, glareY: 50 }) }}
      animate={{
        rotateX: tilt.x,
        rotateY: tilt.y,
        scale: hovered ? scale : 1,
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, mass: 0.5 }}
      style={{ transformStyle: 'preserve-3d', perspective: 800, ...style }}
      className={`relative ${className}`}
    >
      {children}
      {glare && hovered && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden"
          style={{ zIndex: 10 }}
        >
          <div
            style={{
              position: 'absolute',
              width: '180%',
              height: '180%',
              top: `${tilt.glareY - 90}%`,
              left: `${tilt.glareX - 90}%`,
              background: 'radial-gradient(circle, rgba(255,255,255,0.07) 0%, transparent 55%)',
              transform: 'translateZ(1px)',
            }}
          />
        </div>
      )}
    </motion.div>
  )
}
