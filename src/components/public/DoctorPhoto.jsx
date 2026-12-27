// Shows the photo, or the doctor's initials when there is none
export default function DoctorPhoto({ doctor, className = '' }) {
  if (doctor.avatar_url) return <img src={doctor.avatar_url} alt={doctor.name} loading="lazy" className={`w-full object-cover object-top ${className}`} />
  const initials = (doctor.name || '?').replace(/^Dr\.?\s*/i, '').split(/\s+/).slice(0, 2).map(w => w[0]).join('')
  return <div aria-hidden="true" className={`w-full grid place-items-center font-display text-5xl ${className}`} style={{ color: 'var(--gold)', background: 'rgba(201,168,76,.12)' }}>{initials}</div>
}
