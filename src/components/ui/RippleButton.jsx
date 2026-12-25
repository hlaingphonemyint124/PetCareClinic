import { useRef } from 'react'

export function RippleButton({ children, className = '', style = {}, onClick, as: Tag = 'button', href, ...props }) {
  const ref = useRef(null)

  const handleClick = (e) => {
    const btn  = ref.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const x    = e.clientX - rect.left
    const y    = e.clientY - rect.top
    const size = Math.max(rect.width, rect.height) * 2.2

    const ripple = document.createElement('span')
    ripple.style.cssText = `
      position:absolute; border-radius:50%; pointer-events:none;
      width:${size}px; height:${size}px;
      left:${x - size/2}px; top:${y - size/2}px;
      background:rgba(201,168,76,0.25);
      transform:scale(0); animation:rippleAnim 0.55s ease-out forwards;
    `
    btn.appendChild(ripple)
    setTimeout(() => ripple.remove(), 600)
    onClick?.(e)
  }

  const TagEl = href ? 'a' : Tag

  return (
    <TagEl
      ref={ref}
      href={href}
      className={`relative overflow-hidden ${className}`}
      style={style}
      onClick={handleClick}
      {...props}
    >
      {children}
    </TagEl>
  )
}
