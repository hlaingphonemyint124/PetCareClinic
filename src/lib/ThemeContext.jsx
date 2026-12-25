import { createContext, useContext, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

const ThemeCtx = createContext(null)
const initial = () => localStorage.getItem('theme')
  || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initial)
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme) }, [theme])
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    const apply = () => { document.documentElement.setAttribute('data-theme', next); flushSync(() => setTheme(next)) }
    document.startViewTransition ? document.startViewTransition(apply) : apply()
  }
  return (
    <ThemeCtx.Provider value={{ theme, toggle, isDark: theme === 'dark' }}>
      {children}
    </ThemeCtx.Provider>
  )
}

export const useTheme = () => useContext(ThemeCtx)
