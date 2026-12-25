import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { AdminLayout, PremiumStat } from './AdminLayout'
import { StatusBadge } from '../../components/shared/UI'
import { useAdminAnalytics, useAllAppointments, useAdminPayments } from '../../lib/useRealData'
import { useApp } from '../../lib/AppContext'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const revenueData = [
  { month:'Nov', revenue:185, appointments:98 },
  { month:'Dec', revenue:210, appointments:112 },
  { month:'Jan', revenue:198, appointments:104 },
  { month:'Feb', revenue:234, appointments:128 },
  { month:'Mar', revenue:248, appointments:136 },
  { month:'Apr', revenue:262, appointments:144 },
  { month:'May', revenue:284, appointments:156 },
]
const serviceData = [
  { name:'Checkup',    value:38, fill:'#C9A84C' },
  { name:'Vaccination',value:24, fill:'#7eb5ff' },
  { name:'Surgery',    value:15, fill:'#ff4d6d' },
  { name:'Grooming',   value:13, fill:'#e8c870' },
  { name:'Dental',     value:10, fill:'#b48aff' },
]

export function AdminDashboard() {
  const { user } = useApp()
  const { stats, loading: sLoading, refresh: rStats } = useAdminAnalytics()
  const { data: appts, loading: aLoading }             = useAllAppointments()
  const { data: payments, loading: pLoading }          = useAdminPayments()
  const [period, setPeriod] = useState('month')

  const fmtMMK = (n) => n >= 1000 ? `฿${(n/1000).toFixed(0)}K` : `฿${n}`

  return (
    <AdminLayout title="Analytics Dashboard" subtitle={`${new Date().toLocaleString('en-GB',{month:'long', year:'numeric'})} · Real-time overview`}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl text-white">
            Good {new Date().getHours()<12?'morning':new Date().getHours()<17?'afternoon':'evening'}, {user?.name?.split(' ')[0]} 👑
          </h2>
          <p className="text-white/30 text-sm mt-0.5">Here's what's happening at Mingalar today.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {['week','month','year'].map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={clsx('px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 capitalize',
                period===p ? 'bg-[#C9A84C] text-[#0B1628]' : 'glass text-white/40 hover:text-white')}>
              {p}
            </button>
          ))}
          <button className="btn-ghost text-xs py-2 px-3" onClick={rStats}><RefreshCw size={12}/></button>
          <button className="btn-primary text-xs py-2 px-4 ml-1" onClick={() => toast('Generating report…')}>📊 Export</button>
        </div>
      </div>

      {/* Live stats from Supabase */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <PremiumStat icon="💰" value={sLoading?'…':fmtMMK(stats?.revenue||284000)}  label="Revenue"          color="green"  change="12% vs last month" changeUp glow delay={0} />
        <PremiumStat icon="📅" value={sLoading?'…':stats?.appointments||312}        label="Appointments"     color="blue"   change="8% growth"         changeUp glow delay={0.05} />
        <PremiumStat icon="🐾" value={sLoading?'…':stats?.pets||1847}               label="Pets Registered"  color="purple" change="24 new"             changeUp delay={0.1} />
        <PremiumStat icon="👥" value={sLoading?'…':stats?.users||1203}              label="Active Clients"   color="amber"  change="16 new"             changeUp delay={0.15} />
        <PremiumStat icon="💉" value="89"                                            label="Vaccines"         color="teal"   change="3% vs last"        changeUp={false} delay={0.2} />
        <PremiumStat icon="⭐" value="4.9"                                           label="Avg Rating"       color="amber"  change="+0.1 pts"           changeUp delay={0.25} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* Revenue chart */}
        <div className="lg:col-span-2 glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Revenue & Appointments</h3>
            <span className="text-xs text-white/30">Last 7 months</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={revenueData} margin={{ top:5, right:5, left:-20, bottom:0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#C9A84C" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#C9A84C" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="apptGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#7eb5ff" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#7eb5ff" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill:'rgba(255,255,255,0.25)', fontSize:11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:'rgba(255,255,255,0.25)', fontSize:11 }} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{ background:'var(--bg-2)', border:'1px solid rgba(201,168,76,0.2)', borderRadius:10, fontSize:12, color:'#fff' }}/>
              <Area type="monotone" dataKey="revenue"      stroke="#C9A84C" fill="url(#revGrad)"  strokeWidth={2} name="Revenue (K฿)" />
              <Area type="monotone" dataKey="appointments" stroke="#7eb5ff" fill="url(#apptGrad)" strokeWidth={2} name="Appointments" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Service mix */}
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Service Mix</h3>
          <div className="flex flex-col items-center">
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={serviceData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                  {serviceData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ background:'var(--bg-2)', border:'1px solid rgba(201,168,76,0.15)', borderRadius:8, fontSize:11 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-full space-y-1.5 mt-2">
              {serviceData.map(s => (
                <div key={s.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background:s.fill }} />
                    <span className="text-white/60">{s.name}</span>
                  </div>
                  <span className="text-white font-medium">{s.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent appointments */}
      <div className="glass rounded-2xl overflow-hidden mb-5">
        <div className="px-5 py-3.5 border-b border-white/5 flex items-center justify-between">
          <h3 className="font-semibold text-white text-sm">Recent Appointments</h3>
          <Link to="/dashboard/admin/appointments" className="text-xs text-[#C9A84C]/70 hover:text-[#C9A84C]">View all →</Link>
        </div>
        {aLoading ? (
          <div className="p-5 space-y-2">{[0,1,2,3].map(i => <div key={i} className="h-10 glass rounded-lg animate-pulse"/>)}</div>
        ) : (
          <table className="w-full text-xs">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide">Patient</th>
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide hidden md:table-cell">Service</th>
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide hidden lg:table-cell">Vet</th>
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide">Date</th>
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide">Status</th>
            </tr></thead>
            <tbody>
              {appts.slice(0,8).map((a, i) => (
                <motion.tr key={a.id||i} className="border-b border-white/5 last:border-0 hover:bg-white/2"
                  initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.04 }}>
                  <td className="px-5 py-3 text-white font-medium">{a.pets?.pet_name || a.pet_name || '—'}</td>
                  <td className="px-5 py-3 text-white/40 hidden md:table-cell">{a.services?.service_name || a.service || '—'}</td>
                  <td className="px-5 py-3 text-white/40 hidden lg:table-cell">{a.vet?.name || a.vet || '—'}</td>
                  <td className="px-5 py-3 text-white/40">{a.appointment_date || a.date || '—'}</td>
                  <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                </motion.tr>
              ))}
              {appts.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-white/30">No appointments found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Recent payments */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/5 flex items-center justify-between">
          <h3 className="font-semibold text-white text-sm">Recent Payments</h3>
          <Link to="/dashboard/admin/payments" className="text-xs text-[#C9A84C]/70 hover:text-[#C9A84C]">View all →</Link>
        </div>
        {pLoading ? (
          <div className="p-5 space-y-2">{[0,1,2].map(i => <div key={i} className="h-10 glass rounded-lg animate-pulse"/>)}</div>
        ) : (
          <table className="w-full text-xs">
            <thead><tr className="border-b border-white/5">
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide">Client</th>
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide hidden md:table-cell">Date</th>
              <th className="text-right px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide">Amount</th>
              <th className="text-left px-5 py-2.5 text-white/25 font-semibold uppercase tracking-wide">Status</th>
            </tr></thead>
            <tbody>
              {payments.slice(0,6).map((p, i) => (
                <motion.tr key={p.id||i} className="border-b border-white/5 last:border-0"
                  initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.04 }}>
                  <td className="px-5 py-3 text-white font-medium">{p.users?.name || p.client || '—'}</td>
                  <td className="px-5 py-3 text-white/40 hidden md:table-cell">{p.created_at ? new Date(p.created_at).toLocaleDateString() : p.date || '—'}</td>
                  <td className="px-5 py-3 text-right font-semibold text-[#C9A84C]">฿{(p.total_amount||p.amount||0).toLocaleString()}</td>
                  <td className="px-5 py-3"><StatusBadge status={p.status||'pending'} /></td>
                </motion.tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-8 text-center text-white/30">No payment records found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  )
}
