import React from 'react'
import { ThemeProvider } from './lib/ThemeContext'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles/globals.css'

// Always dark mode — set once on load
document.documentElement.setAttribute('data-theme', localStorage.getItem('theme')
  || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider><App /></ThemeProvider>
  </React.StrictMode>
)

// Any photo that fails to load shows the clinic placeholder
window.addEventListener('error', ({ target }) => {
  if (target?.tagName === 'IMG' && !target.src.endsWith('/cover-fallback.svg')) target.src = '/cover-fallback.svg'
}, true)
