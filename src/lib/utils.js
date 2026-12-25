
// ── Format appointment_date (timestamptz) ────────────────────────
export function fmtApptDate(ts) {
  if (!ts) return '—'
  try {
    return new Date(ts).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' })
  } catch { return ts }
}
export function fmtApptTime(ts) {
  if (!ts) return '—'
  try {
    return new Date(ts).toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' })
  } catch { return ts }
}
export function isToday(ts) {
  if (!ts) return false
  try {
    const d = new Date(ts)
    const t = new Date()
    return d.getFullYear()===t.getFullYear() && d.getMonth()===t.getMonth() && d.getDate()===t.getDate()
  } catch { return false }
}
export function isFuture(ts) {
  if (!ts) return false
  try { return new Date(ts) > new Date() } catch { return false }
}
