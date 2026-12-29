import Crud from './Crud'

const person = only => ({ table: 'users', label: 'name', match: 'email', only })
const F = (key, label, extra = {}) => ({ key, label, ...extra })
const PEOPLE = [
  F('name', 'Name', { list: true, required: true }),
  F('email', 'Email (record only)', { list: true, type: 'email' }),
  F('phone', 'Phone', { list: true }),
]
// Records added here have no login; a placeholder keeps the required email unique
const withEmail = v => ({ ...v, email: v.email || `${crypto.randomUUID()}@profile.invalid` })
const active = F('is_active', 'Active', { type: 'checkbox', list: true, start: true })

export const AdminUsers = () => <Crud key="users" title="Users" noun="user" table="users" filter="role" prepare={withEmail}
  fields={[...PEOPLE, F('role', 'Role', { list: true, required: true, options: ['owner', 'vet', 'receptionist', 'admin'], start: 'owner' }), active]} />

export const AdminVets = () => <Crud key="vets" title="Veterinarians" noun="veterinarian" table="users" where={{ role: 'vet' }} prepare={withEmail}
  fields={[...PEOPLE, F('specialty', 'Specialty', { list: true }), F('education', 'Education'), F('experience', 'Experience'), F('work_days', 'Working days (Mon Tue …)', { list: true }), active]} />

export const AdminPets = () => <Crud key="pets" title="Pets" noun="pet" table="pets" filter="species" fields={[
  F('pet_name', 'Pet', { list: true, required: true }),
  F('owner_id', 'Owner', { list: true, required: true, ref: person(u => u.role === 'owner') }),
  F('species', 'Species', { list: true, options: ['Dog', 'Cat', 'Rabbit', 'Bird', 'Reptile', 'Hamster', 'Other'] }),
  F('breed', 'Breed', { list: true }),
  F('gender', 'Gender', { options: ['Male', 'Female', 'Unknown'] }),
  F('birth_date', 'Birth date', { type: 'date' }),
  F('weight', 'Weight (kg)', { type: 'number', list: true }),
  F('allergies', 'Allergies'), F('microchip', 'Microchip'), F('notes', 'Notes'),
]} />

export const AdminAppointments = () => <Crud key="appts" title="Appointments" noun="appointment" table="appointments" filter="status" fields={[
  F('appointment_date', 'Date and time', { list: true, required: true, type: 'datetime' }),
  F('pet_id', 'Pet', { list: true, required: true, ref: { table: 'pets', label: 'pet_name' } }),
  F('vet_id', 'Veterinarian', { list: true, ref: person(u => u.role === 'vet') }),
  F('service_name', 'Service', { list: true, required: true }),
  F('duration_minutes', 'Minutes', { type: 'number', fallback: 30, start: 30 }),
  F('status', 'Status', { list: true, required: true, options: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'], start: 'pending' }),
  F('room', 'Room'), F('notes', 'Notes'),
]} />

export const money = [
  F('invoice_number', 'Invoice no.', { list: true, sample: 'INV-1001' }),
  F('user_id', 'Client', { list: true, required: true, csv: 'client_email', sample: 'kyawzin@petowner.com', ref: person(u => u.role === 'owner') }),
  F('subtotal', 'Subtotal (฿)', { type: 'number', required: true, fallback: 0, sample: 500 }),
  F('tax_amount', 'Tax (฿)', { type: 'number', fallback: 0, sample: 35 }),
  F('discount', 'Discount (฿)', { type: 'number', fallback: 0, sample: 0 }),
  F('status', 'Status', { list: true, required: true, options: ['pending', 'paid', 'partial', 'refunded', 'void'], start: 'pending', sample: 'paid' }),
  F('payment_method', 'Method', { list: true, options: ['cash', 'card', 'qr', 'transfer', 'insurance'], sample: 'cash' }),
  F('notes', 'Notes', { sample: 'Example row, delete before importing' }),
]
export const total = v => ({ ...v,
  invoice_number: v.invoice_number || `INV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
  total_amount: Math.max(0, Math.round((v.subtotal + v.tax_amount - v.discount) * 100) / 100) })
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
function printInvoice(row, shown) {
  const w = window.open('', '_blank')
  if (!w) return
  const lines = Object.entries({ ...shown, Subtotal: row.subtotal, Tax: row.tax_amount, Discount: row.discount, 'Total (THB)': row.total_amount })
  w.document.write(`<title>${esc(row.invoice_number)}</title><body style="font-family:sans-serif;max-width:600px;margin:40px auto"><h1>Mingalar Pet Clinic</h1><p>No. 45, Pyay Road, Kamayut, Yangon</p><table style="width:100%">${lines.map(([k, v]) => `<tr><td style="padding:6px 0">${esc(k)}</td><td style="text-align:right">${esc(v)}</td></tr>`).join('')}</table>`)
  w.document.close()
  w.print()
}

export const AdminPayments = () => <Crud key="pay" title="Payments" noun="payment" table="payments" filter="status" csv="invoice_number" prepare={total} fields={money} />

export const AdminInvoices = () => <Crud key="inv" title="Invoices" noun="invoice" table="payments" filter="status" csv="invoice_number" prepare={total} fields={money} rowAction={['Print', printInvoice]} />
