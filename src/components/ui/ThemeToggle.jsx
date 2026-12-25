import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../lib/ThemeContext'

export function ThemeToggle({ className = '' }) {
  const { isDark, toggle } = useTheme()
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button type="button" className={`theme-btn ${className}`} onClick={toggle} title={label} aria-label={label}>
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}
