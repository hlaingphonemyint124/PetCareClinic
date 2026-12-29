import { Notifications, ProfileMenu } from '../../components/shared/HeaderMenus'
import Sidebar from '../../components/layout/Sidebar'
import { ThemeToggle } from '../../components/ui/ThemeToggle'

export function DashLayout({ title, subtitle, children }) {
  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-1)' }}>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="app-header h-16 flex items-center justify-between gap-3 px-6 flex-shrink-0"
          style={{ background: 'var(--navbar-bg)', borderBottom: '1px solid var(--border-gold)' }}>
          <div className="min-w-0">
            <h1 className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{title}</h1>
            {subtitle && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>}
          </div>
          <div className="flex gap-2"><ThemeToggle /><Notifications /><ProfileMenu /></div>
        </header>
        <main className="page-in flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
