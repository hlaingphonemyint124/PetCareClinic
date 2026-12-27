export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Based on the doctor's working days in Yangon time (UTC+6:30)
export function availability(v) {
  if (v.is_available === false) return { label: 'Not taking bookings', open: false, today: false }
  const i = (new Date(Date.now() + 6.5 * 3600e3).getUTCDay() + 6) % 7
  const works = d => !v.work_days || v.work_days.includes(DAYS[d % 7])
  if (works(i)) return { label: 'Available today', open: true, today: true }
  const next = [1, 2, 3, 4, 5, 6].find(n => works(i + n))
  return { label: next ? `Next: ${DAYS[(i + next) % 7]}` : 'Days not set', open: true, today: false }
}
