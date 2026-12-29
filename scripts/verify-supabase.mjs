// Tests each role against your real Supabase. It creates temporary records and removes them.
// PowerShell: $env:ADMIN_PW="..."; $env:VET_PW="..."; $env:REC_PW="..."; $env:OWNER_PW="..."; node scripts/verify-supabase.mjs
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(readFileSync('.env', 'utf8').split(/\r?\n/).filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]))
const client = () => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
let failed = 0
const report = (ok, name, why = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !why ? '' : ': ' + why}`) }
const run = async (name, query) => { const { data, error } = await query; report(!error && data?.length > 0, name, error?.message || 'no row affected'); return data?.[0] }
const refused = async (name, query) => { const { data, error } = await query; report(!!error || !data?.length, name, 'this should have been blocked') }
async function crud(db, label, table, row, change) {
  const made = await run(`${label}: create`, db.from(table).insert(row).select())
  if (!made) return
  await run(`${label}: update`, db.from(table).update(change).eq('id', made.id).select())
  await run(`${label}: delete`, db.from(table).delete().eq('id', made.id).select())
}
async function signIn(email, key) {
  const db = client()
  const { data, error } = await db.auth.signInWithPassword({ email, password: process.env[key] || '' })
  report(!error, `sign in ${email}`, error?.message || '')
  return error ? null : { db, id: data.user.id }
}
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const today = new Date().toISOString().slice(0, 10)

const anon = client()
const { error: sent } = await anon.from('contact_messages').insert({ name: 'TEST', email: 'test@example.com', subject: 'TEST', message: 'TEST' })
report(!sent, 'visitor: send contact message', sent?.message)
await refused('visitor: cannot read users', anon.from('users').select('id'))
await refused('visitor: cannot read messages', anon.from('contact_messages').select('id'))

const admin = await signIn('admin@mingalarpetclinic.com', 'ADMIN_PW')
if (admin) {
  await crud(admin.db, 'admin service', 'services', { service_name: 'TEST service', category: 'consultation', price: 1, duration_minutes: 15 }, { price: 2 })
  await crud(admin.db, 'admin blog', 'blog_posts', { title: 'TEST post', slug: `test-${Date.now()}`, is_published: false }, { title: 'TEST edited' })
  await run('admin: read and remove test message', admin.db.from('contact_messages').delete().eq('subject', 'TEST').select())
  const path = `test-${Date.now()}.png`
  const up = await admin.db.storage.from('blog-covers').upload(path, png, { contentType: 'image/png' })
  report(!up.error, 'admin: upload photo', up.error?.message)
  if (!up.error) await run('admin: delete photo', admin.db.storage.from('blog-covers').remove([path]))
}
const owner = await signIn('kyawzin@petowner.com', 'OWNER_PW')
if (owner) {
  await crud(owner.db, 'owner pet', 'pets', { owner_id: owner.id, pet_name: 'TEST pet', species: 'Dog' }, { breed: 'TEST' })
  await refused('owner: cannot become admin', owner.db.from('users').update({ role: 'admin' }).eq('id', owner.id).select())
  await refused('owner: cannot create payments', owner.db.from('payments').insert({ user_id: owner.id, total_amount: 0 }).select())
}
const vet = await signIn('htetaung@mingalarpetclinic.com', 'VET_PW')
const desk = await signIn('eiphyu@mingalarpetclinic.com', 'REC_PW')
if (vet) {
  const { data: pet } = await vet.db.from('pets').select('id').limit(1).single()
  if (pet) await crud(vet.db, 'vet record', 'medical_records', { pet_id: pet.id, vet_id: vet.id, visit_date: today, diagnosis: 'TEST' }, { notes: 'TEST' })
  else report(false, 'vet record', 'add one pet first')
}
if (desk) {
  await crud(desk.db, 'reception customer', 'users', { id: crypto.randomUUID(), role: 'owner', name: 'TEST customer', email: `test-${Date.now()}@profile.invalid` }, { phone: '000' })
  await refused('reception: cannot create staff', desk.db.from('users').insert({ role: 'admin', name: 'TEST', email: `x-${Date.now()}@profile.invalid` }).select())
}
console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.')
process.exitCode = failed ? 1 : 0
