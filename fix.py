import re,glob
def rd(f): return open(f,encoding='utf-8').read()
def put(f,s): open(f,'w',encoding='utf-8').write(s)
def sub(f,a,b,c=1):
    s,n=re.subn(a,lambda m:b(m) if callable(b) else b,rd(f),count=c,flags=re.S); assert n,(f,a); put(f,s)
put('src/lib/ThemeContext.jsx','''import { createContext, useContext, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'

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
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <ThemeCtx.Provider value={{ theme, toggle, isDark: theme === 'dark' }}>
      {children}
      <button type="button" className="theme-fab" onClick={toggle} title={label} aria-label={label}>
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </ThemeCtx.Provider>
  )
}

export const useTheme = () => useContext(ThemeCtx)
''')
sub('src/main.jsx',r"document\.documentElement\.setAttribute\('data-theme', 'dark'\)","document.documentElement.setAttribute('data-theme', localStorage.getItem('theme')\n  || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))")
# Sidebar: slide-in drawer below 1024px
f='src/components/layout/Sidebar.jsx'
sub(f,r"(const rc = ROLE_CONFIG\[role\]\n)",lambda m:m[1]+"  const [open, setOpen] = useState(false)\n  const { pathname } = useLocation()\n  useEffect(() => setOpen(false), [pathname])\n")
sub(f,r"<motion\.aside\s+className=\"w-\[232px\] h-screen sticky top-0",'''<>
    <button type="button" className="nav-burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} /></button>
    {open && <div className="nav-scrim" onClick={() => setOpen(false)} />}
    <aside
      className={`app-sidebar ${open ? 'is-open' : ''} w-[232px] h-screen sticky top-0''')
sub(f,r"flex-shrink-0\"(\s+style=\{\{ background: )'rgba\(6,11,22,0\.97\)'",lambda m:"flex-shrink-0`}"+m[1]+"'var(--glass-strong-bg)'")
sub(f,r"\s+initial=\{\{ x: -232, opacity: 0 \}\}\s+animate=\{\{ x: 0, opacity: 1 \}\}\s+transition=\{\{[^}]*\}\}","")
sub(f,r"</motion\.aside>","</aside>\n    </>")
s=rd(f)
put(f,"import { useEffect, useState } from 'react'\nimport { useLocation } from 'react-router-dom'\nimport { Menu } from 'lucide-react'\n"+s)
sub('src/pages/admin/AdminLayout.jsx',r"<header className=\"","<header className=\"app-header ")
sub('src/pages/admin/AdminLayout.jsx',r"<div className=\"flex items-center gap-2 rounded-xl px-3 py-2","<div className=\"hidden md:flex items-center gap-2 rounded-xl px-3 py-2")
# Hard-coded dark surfaces follow the theme
n=0
for f in glob.glob('src/**/*.jsx',recursive=True):
    s=rd(f)
    s,a=re.subn(r"(background(?:Color)?:\s*['\"`][^'\"`\n]*?)rgba\(\s*(?:11,\s*22,\s*40|8,\s*16,\s*32|15,\s*18,\s*28|7,\s*12,\s*22|6,\s*12,\s*24|6,\s*11,\s*22)\s*,",r"\1rgba(var(--card-rgb),",s)
    s,b=re.subn(r"(background(?:Color)?:\s*)'#(?:0d1a2e|07101e|0a0d16|0a1628|080f1c|102030|0a1a3a)'",r"\1'var(--bg-2)'",s)
    n+=a+b
    put(f,s)
# Photo heroes keep white text in both themes
for f in ('src/components/public/page-sections/HeroSection.jsx','src/pages/public/Blogdetailpage.jsx'):
    s=rd(f)
    pat=r"<section\b" if 'Hero' in f else r"<div(?=[^>]*className=\{`relative overflow-hidden)"
    s,k=re.subn(pat,lambda m:m[0]+' data-theme="dark"',s,count=1); print(f.split('/')[-1],k); put(f,s)
L='[data-theme="light"]'; skip=':not([data-theme="dark"] *)'
css=f'''
/* Light theme */
{L} {{ --gold:#94731c; --text-primary:#14213a; --text-muted:#4b5872; --text-faint:#66728a; --bg-1:#f6f7fb; --bg-2:#eef1f7; --bg-3:#e6eaf3;
  --bg-card:#ffffff; --bg-input:#ffffff; --bg-hover:rgba(148,115,28,.08); --border-subtle:rgba(20,33,58,.11); --border-gold:rgba(148,115,28,.28);
  --glass-bg:rgba(255,255,255,.85); --glass-strong-bg:rgba(255,255,255,.97); --navbar-bg:rgba(255,255,255,.92); --card-rgb:255,255,255;
  --scrollbar-track:#eef1f7; --scrollbar-thumb:#c5cddd; --shadow-card:0 6px 24px rgba(20,33,58,.09); color-scheme:light; }}
[data-theme="dark"] {{ color-scheme:dark; }}
section[data-theme="dark"], div[data-theme="dark"] {{ color:var(--text-primary); }}
{L} :is(.card,.glass,.modal-box) {{ background:#fff !important; border-color:var(--border-subtle); box-shadow:var(--shadow-card); }}
{L} :is(.form-input,.form-select,.form-textarea,.input,input,select,textarea){skip} {{ background-color:#fff; color:var(--text-primary); border-color:rgba(20,33,58,.18); }}
{L} .btn-ghost{skip} {{ border-color:rgba(20,33,58,.2); }}
{L} .btn-primary {{ color:#fff; }}
{L} .text-white{skip}:not(.btn-primary) {{ color:var(--text-primary); }}
{L} :is([class*="text-white/"]){skip} {{ color:var(--text-muted); }}
{L} :is([class*="bg-white/"]){skip} {{ background-color:rgba(20,33,58,.05); }}

.theme-fab {{ position:fixed; right:16px; bottom:calc(84px + env(safe-area-inset-bottom,0px)); z-index:90; width:44px; height:44px; border-radius:50%;
  display:grid; place-items:center; background:var(--glass-strong-bg); color:var(--gold); border:1px solid var(--border-gold); box-shadow:var(--shadow-card); transition:transform .2s; }}
.theme-fab:hover {{ transform:translateY(-2px) rotate(12deg); }}

/* Dashboard on phones and tablets */
.nav-burger, .nav-scrim {{ display:none; }}
@media (max-width:1023px) {{
  .app-sidebar {{ position:fixed !important; inset:0 auto 0 0; z-index:80; height:100dvh; transform:translateX(-100%); visibility:hidden; transition:transform .28s ease, visibility .28s; }}
  .app-sidebar.is-open {{ transform:none; visibility:visible; box-shadow:0 0 40px rgba(0,0,0,.4); }}
  .nav-burger {{ display:grid; place-items:center; position:fixed; top:12px; left:12px; z-index:60; width:40px; height:40px; border-radius:10px; background:var(--glass-strong-bg); color:var(--text-primary); border:1px solid var(--border-gold); }}
  .nav-scrim {{ display:block; position:fixed; inset:0; z-index:70; background:rgba(3,8,18,.6); animation:pageIn .2s; }}
  .app-sidebar ~ div header, .app-sidebar ~ main header {{ padding-left:64px !important; }}
  .app-header h1 + p {{ display:none; }}
}}
@media (max-width:639px) {{
  main {{ min-width:0; }}
  main .grid-cols-3, main .grid-cols-4 {{ grid-template-columns:repeat(2,minmax(0,1fr)); }}
  main [class*="p-6"] {{ padding:14px; }}
}}
.stat-card {{ transition:transform .2s ease; }}
.stat-card:hover {{ transform:translateY(-3px); }}
'''
open('src/styles/globals.css','a').write(css); print('surfaces',n)
