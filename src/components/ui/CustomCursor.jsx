import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

export function CustomCursor() {
  const cursorX  = useMotionValue(-100)
  const cursorY  = useMotionValue(-100)
  const trailX   = useSpring(cursorX, { stiffness: 120, damping: 22, mass: 0.4 })
  const trailY   = useSpring(cursorY, { stiffness: 120, damping: 22, mass: 0.4 })
  const [hovered, setHovered] = useState(false)
  const [clicking, setClicking] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [isPaw, setIsPaw] = useState(false)
  const [enabled, setEnabled] = useState(false)

  // Detect fine-pointer (mouse/trackpad) + no reduced-motion preference.
  // Re-checks on change so a device switching pointer modes (e.g. tablet
  // with an attached mouse) behaves correctly.
  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const update = () => setEnabled(finePointer.matches && !reducedMotion.matches)
    update()

    finePointer.addEventListener('change', update)
    reducedMotion.addEventListener('change', update)
    return () => {
      finePointer.removeEventListener('change', update)
      reducedMotion.removeEventListener('change', update)
    }
  }, [])

  // Toggle a body class so globals.css knows to hide the native cursor.
  // Only added once this component is actually mounted AND enabled —
  // guarantees the user never ends up with no visible cursor at all.
  useEffect(() => {
    if (enabled) {
      document.body.classList.add('custom-cursor-active')
    } else {
      document.body.classList.remove('custom-cursor-active')
    }
    return () => document.body.classList.remove('custom-cursor-active')
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    const move = (e) => { cursorX.set(e.clientX); cursorY.set(e.clientY) }
    const down = () => setClicking(true)
    const up   = () => setClicking(false)
    const enter = () => setHidden(false)
    const leave = () => setHidden(true)

    window.addEventListener('mousemove', move)
    window.addEventListener('mousedown', down)
    window.addEventListener('mouseup', up)
    document.addEventListener('mouseenter', enter)
    document.addEventListener('mouseleave', leave)

    // Hover detection for interactive elements via event delegation —
    // a single pair of listeners instead of attaching to every matched
    // element and re-scanning the whole DOM on every mutation (which was
    // expensive on pages with frequent re-renders like dashboards/tables).
    const interactiveSelector = 'a, button, [role="button"], input, textarea, select, .cursor-pointer'

    const onOver = (e) => {
      const el = e.target.closest?.(interactiveSelector)
      if (el) { setHovered(true); setIsPaw(el.dataset.paw === 'true') }
    }
    const onOut = (e) => {
      const el = e.target.closest?.(interactiveSelector)
      if (el) { setHovered(false); setIsPaw(false) }
    }

    document.addEventListener('mouseover', onOver)
    document.addEventListener('mouseout', onOut)

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      document.removeEventListener('mouseenter', enter)
      document.removeEventListener('mouseleave', leave)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <>
      {/* Outer ring — trails behind */}
      <motion.div
        className="pointer-events-none fixed z-[9999] rounded-full"
        style={{
          x: trailX, y: trailY,
          translateX: '-50%', translateY: '-50%',
          opacity: hidden ? 0 : 1,
        }}
        animate={{
          width:  hovered ? 44 : clicking ? 20 : 36,
          height: hovered ? 44 : clicking ? 20 : 36,
          border: hovered
            ? '1.5px solid rgba(201,168,76,0.7)'
            : '1.5px solid rgba(201,168,76,0.35)',
          background: hovered ? 'rgba(201,168,76,0.06)' : 'transparent',
        }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      />
      {/* Inner dot — snaps to cursor */}
      <motion.div
        className="pointer-events-none fixed z-[9999] rounded-full"
        style={{
          x: cursorX, y: cursorY,
          translateX: '-50%', translateY: '-50%',
          opacity: hidden ? 0 : 1,
        }}
        animate={{
          width:  clicking ? 6 : hovered ? 6 : 7,
          height: clicking ? 6 : hovered ? 6 : 7,
          background: hovered ? '#C9A84C' : 'rgba(201,168,76,0.9)',
          scale: clicking ? 0.6 : 1,
        }}
        transition={{ duration: 0.1 }}
      >
        {isPaw && (
          <span className="absolute -top-4 -left-4 text-lg select-none pointer-events-none opacity-90">🐾</span>
        )}
      </motion.div>
    </>
  )
}
