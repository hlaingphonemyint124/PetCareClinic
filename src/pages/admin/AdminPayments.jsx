import { useState } from 'react'
import { motion } from 'framer-motion'
import { RefreshCw, Search, Download } from 'lucide-react'
import { AdminLayout, PremiumStat } from './AdminLayout'
import { StatusBadge, Modal, SectionHeader } from '../../components/shared/UI'
import { useAdminPayments, markPaymentPaid } from '../../lib/useRealData'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export function AdminPayments() {
  const { data, loading, refresh } = useAdminPayments()
  const [search,   setSearch]   = useState('')
  const [filter,   setFilter]   = useState('all')
  const [selected, setSelected] = useState(null)
  const [method,   setMethod]   = useState('cash')

  const filtered = data.filter(p => {
    const name = (p.user?.name || p.client || '').toLowerCase()
    const inv  = (p.invoice_number || '').toLowerCase()
    const s    = search.toLowerCase()
    const matchSearch = !s || name.includes(s) || inv.includes(s)
    const matchStatus = filter === 'all' || p.status === filter
    return matchSearch && matchStatus
  })

  const totalPaid    = data.filter(p => p.status === 'paid')   .reduce((s, p) => s + Number(p.total_amount||0), 0)
  const totalPending = data.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.total_amount||0), 0)
  const fmtB = (n) => `฿${Number(n||0).toLocaleString()}`
  const fmtDate = (ts) => { try { return new Date(ts).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) } catch { return ts || '—' } }

  const handleMarkPaid = async (id) => {
    const r = await markPaymentPaid(id, method)
    if (r.success) { toast.success('Payment recorded as paid! ✅'); refresh(); setSelected(null) }
    else toast.error(r.error || 'Update failed')
  }

  return (
    <AdminLayout title="Payments & Invoices" subtitle={`฿${totalPaid.toLocaleString()} collected · ฿${totalPending.toLocaleString()} outstanding`}>
      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <PremiumStat icon="💰" value={fmtB(totalPaid)}                   label="Total Collected"  color="green"  delay={0}    glow />
        <PremiumStat icon="⏳" value={fmtB(totalPending)}                 label="Outstanding"      color="amber"  delay={0.07} />
        <PremiumStat icon="✅" value={data.filter(p=>p.status==='paid').length}   label="Paid Invoices"    color="blue"   delay={0.14} />
        <PremiumStat icon="📄" value={data.filter(p=>p.status==='pending').length} label="Pending Invoices" color="red"    delay={0.21} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex gap-2 flex-wrap">
          {['all','paid','pending','partial','refunded','void'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={clsx('px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all',
                filter===s ? 'bg-[#C9A84C] text-[#0B1628]' : 'glass text-white/40 hover:text-white/70')}>
              {s==='all'?`All (${data.length})`:s}
            </button>
          ))}
        </div>
        <div className="relative ml-auto">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
          <input className="form-input pl-8 py-2 text-sm w-52" placeholder="Search name or invoice…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn-ghost text-sm py-2 px-3" onClick={refresh}><RefreshCw size={14}/></button>
        <button className="btn-ghost text-sm py-2 px-3" onClick={() => toast('Exporting CSV…')}><Download size={14}/> Export</button>
      </div>

      {loading ? (
        <div className="space-y-2">{[0,1,2,3,4].map(i => <div key={i} className="glass rounded-xl h-14 animate-pulse"/>)}</div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Invoice #</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Client</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Date</th>
              <th className="text-right px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Amount</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide hidden sm:table-cell">Method</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Status</th>
              <th className="text-left px-4 py-3 text-white/25 text-xs font-semibold uppercase tracking-wide">Action</th>
            </tr></thead>
            <tbody>
              {filtered.map((p, i) => (
                <motion.tr key={p.id||i} className="border-b border-white/5 last:border-0 hover:bg-white/2 cursor-pointer"
                  onClick={() => setSelected(p)}
                  initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.04 }}>
                  <td className="px-4 py-3 text-[#C9A84C] text-xs font-mono">{p.invoice_number || `#${p.id}`}</td>
                  <td className="px-4 py-3 text-white font-medium">{p.user?.name || p.client || '—'}</td>
                  <td className="px-4 py-3 text-white/40 text-xs hidden md:table-cell">{fmtDate(p.created_at)}</td>
                  <td className="px-4 py-3 text-right font-bold text-[#C9A84C] font-display">{fmtB(p.total_amount)}</td>
                  <td className="px-4 py-3 text-white/40 text-xs capitalize hidden sm:table-cell">{p.payment_method || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                    {p.status !== 'paid' ? (
                      <button className="btn-primary text-xs py-1.5 px-3"
                        onClick={() => setSelected(p)}>Mark Paid</button>
                    ) : (
                      <button className="btn-ghost text-xs py-1.5 px-3"
                        onClick={() => toast('Generating PDF…')}>Receipt</button>
                    )}
                  </td>
                </motion.tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-white/30">No payment records found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Invoice Detail / Mark Paid Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="💳 Invoice Details" size="lg">
        {selected && (
          <div>
            {/* Invoice header */}
            <div className="glass rounded-xl p-4 mb-4">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="font-display text-lg text-white">🐾 Mingalar Pet Clinic</div>
                  <div className="text-white/30 text-xs">No. 45, Pyay Road, Kamayut, Yangon</div>
                </div>
                <div className="text-right">
                  <div className="text-[#C9A84C] font-bold font-mono">{selected.invoice_number || `#${selected.id}`}</div>
                  <div className="text-white/30 text-xs">{fmtDate(selected.created_at)}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-white/25 mb-1">Bill To</div>
                  <div className="text-white font-medium">{selected.user?.name || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-white/25 mb-1">Status</div>
                  <StatusBadge status={selected.status} />
                </div>
              </div>
            </div>

            {/* Line items */}
            {selected.payment_items?.length > 0 && (
              <div className="glass rounded-xl overflow-hidden mb-4">
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-white/5">
                    <th className="text-left px-4 py-2.5 text-white/25">Description</th>
                    <th className="text-center px-4 py-2.5 text-white/25">Qty</th>
                    <th className="text-right px-4 py-2.5 text-white/25">Price</th>
                    <th className="text-right px-4 py-2.5 text-white/25">Total</th>
                  </tr></thead>
                  <tbody>
                    {selected.payment_items.map((item, i) => (
                      <tr key={i} className="border-b border-white/5 last:border-0">
                        <td className="px-4 py-2.5 text-white">{item.description}</td>
                        <td className="px-4 py-2.5 text-white/40 text-center">{item.quantity}</td>
                        <td className="px-4 py-2.5 text-white/40 text-right">{fmtB(item.unit_price)}</td>
                        <td className="px-4 py-2.5 text-white font-medium text-right">{fmtB(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totals */}
            <div className="flex justify-end mb-5">
              <div className="glass rounded-xl p-3.5 min-w-[200px] text-sm space-y-1.5">
                <div className="flex justify-between"><span className="text-white/40">Subtotal</span><span className="text-white">{fmtB(selected.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-white/40">Tax</span><span className="text-white">{fmtB(selected.tax_amount)}</span></div>
                {Number(selected.discount) > 0 && <div className="flex justify-between"><span className="text-white/40">Discount</span><span className="text-[#C9A84C]">-{fmtB(selected.discount)}</span></div>}
                <div className="border-t border-white/10 pt-1.5 flex justify-between font-bold">
                  <span className="text-white">Total</span>
                  <span className="text-[#C9A84C] font-display text-base">{fmtB(selected.total_amount)}</span>
                </div>
              </div>
            </div>

            {/* Mark paid section */}
            {selected.status !== 'paid' && (
              <div className="glass rounded-xl p-4 mb-4">
                <div className="text-xs text-white/40 mb-2">Payment Method</div>
                <div className="flex gap-2 flex-wrap">
                  {['cash','card','qr','transfer'].map(m => (
                    <button key={m} onClick={() => setMethod(m)}
                      className={clsx('px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all',
                        method===m ? 'bg-[#C9A84C] text-[#0B1628]' : 'glass text-white/40 hover:text-white/70')}>
                      {m === 'qr' ? 'QR Code' : m.charAt(0).toUpperCase()+m.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <button className="btn-ghost text-sm py-2.5" onClick={() => setSelected(null)}>Close</button>
              <button className="btn-ghost text-sm py-2.5" onClick={() => toast('Generating PDF…')}><Download size={14}/> PDF</button>
              {selected.status !== 'paid' && (
                <button className="btn-primary text-sm py-2.5" onClick={() => handleMarkPaid(selected.id)}>
                  ✅ Mark as Paid ({method})
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}
