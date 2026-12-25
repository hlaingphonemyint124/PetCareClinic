import { useRef, useState } from 'react'

export function SpotlightCard({ children, className = '', style = {}, spotColor = 'rgba(201,168,76,0.07)' }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: 0, y: 0, show: false })

  const handleMouseMove = (e) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, show: true })
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos(p => ({ ...p, show: false }))}
      className={`relative overflow-hidden ${className}`}
      style={style}
    >
      {pos.show && (
        <div
          className="pointer-events-none absolute rounded-full transition-opacity duration-300"
          style={{
            width: 320,
            height: 320,
            left: pos.x - 160,
            top:  pos.y - 160,
            background: `radial-gradient(circle, ${spotColor} 0%, transparent 70%)`,
            zIndex: 0,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  )
}
