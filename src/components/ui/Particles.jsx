// Gold particle floats — rendered as pure CSS animations,
// no JS on every frame, no canvas, minimal CPU/GPU cost.
export function GoldParticles({ count = 24, className = '' }) {
  const particles = Array.from({ length: count }, (_, i) => ({
    id:      i,
    size:    Math.random() * 2.5 + 1.2,
    x:       Math.random() * 100,
    delay:   Math.random() * 14,
    dur:     Math.random() * 8 + 11,
    opacity: Math.random() * 0.3 + 0.08,
    drift:   (Math.random() - 0.5) * 55,
  }))

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            width:     p.size,
            height:    p.size,
            left:      `${p.x}%`,
            bottom:    '-10px',
            background: `radial-gradient(circle, rgba(201,168,76,${p.opacity}), transparent)`,
            animation: `particleFloat ${p.dur}s ${p.delay}s linear infinite`,
            '--drift': `${p.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

// Soft ambient background orbs — large blurred radial gradients that
// float slowly. Pure CSS animation, no JS involvement after mount.
export function FloatingOrbs({ className = '' }) {
  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
      <div
        className="absolute rounded-full opacity-[0.03]"
        style={{
          width: 600, height: 600,
          top: '10%', left: '-15%',
          background: 'radial-gradient(circle, #C9A84C, transparent 70%)',
          filter: 'blur(60px)',
          animation: 'floatOrb1 22s ease-in-out infinite',
        }}
      />
      <div
        className="absolute rounded-full opacity-[0.025]"
        style={{
          width: 500, height: 500,
          top: '40%', right: '-10%',
          background: 'radial-gradient(circle, #7eb5ff, transparent 70%)',
          filter: 'blur(60px)',
          animation: 'floatOrb2 28s ease-in-out infinite',
        }}
      />
      <div
        className="absolute rounded-full opacity-[0.02]"
        style={{
          width: 400, height: 400,
          bottom: '5%', left: '30%',
          background: 'radial-gradient(circle, #C9A84C, transparent 70%)',
          filter: 'blur(70px)',
          animation: 'floatOrb3 18s ease-in-out infinite',
        }}
      />
    </div>
  )
}
