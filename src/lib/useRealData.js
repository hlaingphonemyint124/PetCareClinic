/**
 * useRealData.js — Mingalar Pet Clinic
 * Fixed: session-ready gating, correct field names, admin queries, owner booking payload
 */
import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'
import { useLive } from './live'
import { useApp } from './AppContext'
import {
  DEMO_PETS, DEMO_APPOINTMENTS, DEMO_RECORDS,
  DEMO_VACCINES, DEMO_INVOICES, DEMO_SERVICES, DEMO_QUEUE
} from './demoData'

// ── Generic fetcher with demo fallback ──────────────────────────
async function sb(query, fallback = []) {
  try {
    const { data, error } = await query
    if (!error && data != null) return data
    console.warn('[useRealData]', error?.message)
  } catch (e) {
    console.warn('[useRealData] offline', e?.message)
  }
  return fallback
}

const todayStr = () => new Date().toISOString().split('T')[0]

function vaccineStatus(next_due_date) {
  if (!next_due_date) return 'ok'
  const days = Math.floor((new Date(next_due_date) - new Date()) / 86400000)
  if (days < 0)  return 'overdue'
  if (days < 30) return 'upcoming'
  return 'ok'
}

// ── Hook factory: gates on sessionReady ────────────────────────
function useSessionGatedHook(fetcher, deps = []) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const result = await fetcher()
    setData(result)
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionReady, ...deps])

  useEffect(() => {
    if (sessionReady) load()
    else setLoading(true)
  }, [sessionReady, load])

  useLive(load, sessionReady)
  return { data, loading, refresh: load }
}

// ════════════════════════════════════════════════════════════════
// OWNER HOOKS
// ════════════════════════════════════════════════════════════════

export function useOwnerPets(ownerId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!ownerId) { setLoading(false); return }
    const res = await sb(
      supabase.from('pets')
        .select('*')
        .eq('owner_id', ownerId)
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      DEMO_PETS.slice(0, 2)
    )
    setData(res)
    setLoading(false)
  }, [ownerId])

  useEffect(() => { if (sessionReady && ownerId) load() }, [sessionReady, ownerId, load])
  useLive(load, !!(sessionReady && ownerId))
  return { data, loading, refresh: load }
}

export function useOwnerAppointments(ownerId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!ownerId) { setLoading(false); return }
    const pets = await sb(
      supabase.from('pets').select('id').eq('owner_id', ownerId),
      []
    )
    if (!pets.length) { setData([]); setLoading(false); return }
    const petIds = pets.map(p => p.id)
    const res = await sb(
      supabase.from('appointments')
        .select(`
          *,
          pets (pet_name, species, breed),
          vet:vet_id (name),
          services (service_name, price)
        `)
        .in('pet_id', petIds)
        .order('appointment_date', { ascending: false })
        .limit(50),
      DEMO_APPOINTMENTS.map(a => ({
        ...a,
        appointment_date: a.date + 'T' + a.time,
        pets: { pet_name: a.pet_name, species: 'Dog' },
        vet: { name: a.vet },
        services: { service_name: a.service, price: 500 },
      }))
    )
    setData(res)
    setLoading(false)
  }, [ownerId])

  useEffect(() => { if (sessionReady && ownerId) load() }, [sessionReady, ownerId, load])
  useLive(load, !!(sessionReady && ownerId))
  return { data, loading, refresh: load }
}

export function useOwnerRecords(ownerId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!ownerId) { setLoading(false); return }
    const pets = await sb(
      supabase.from('pets').select('id').eq('owner_id', ownerId), []
    )
    if (!pets.length) { setData([]); setLoading(false); return }
    const petIds = pets.map(p => p.id)
    const res = await sb(
      supabase.from('medical_records')
        .select('*, pets (pet_name), vet:vet_id (name)')
        .in('pet_id', petIds)
        .order('visit_date', { ascending: false }),
      DEMO_RECORDS
    )
    setData(res)
    setLoading(false)
  }, [ownerId])

  useEffect(() => { if (sessionReady && ownerId) load() }, [sessionReady, ownerId, load])
  useLive(load, !!(sessionReady && ownerId))
  return { data, loading, refresh: load }
}

export function useOwnerVaccinations(ownerId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!ownerId) { setLoading(false); return }
    const pets = await sb(
      supabase.from('pets').select('id').eq('owner_id', ownerId), []
    )
    if (!pets.length) { setData([]); setLoading(false); return }
    const petIds = pets.map(p => p.id)
    const res = await sb(
      supabase.from('vaccinations')
        .select('*, pets (pet_name)')
        .in('pet_id', petIds)
        .order('next_due_date', { ascending: true }),
      DEMO_VACCINES
    )
    setData(res.map(v => ({ ...v, status: vaccineStatus(v.next_due_date) })))
    setLoading(false)
  }, [ownerId])

  useEffect(() => { if (sessionReady && ownerId) load() }, [sessionReady, ownerId, load])
  useLive(load, !!(sessionReady && ownerId))
  return { data, loading, refresh: load }
}

export function useOwnerBilling(userId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!userId) { setLoading(false); return }
    const res = await sb(
      supabase.from('payments')
        .select('*, payment_items (*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      DEMO_INVOICES
    )
    setData(res)
    setLoading(false)
  }, [userId])

  useEffect(() => { if (sessionReady && userId) load() }, [sessionReady, userId, load])
  useLive(load, !!(sessionReady && userId))
  return { data, loading, refresh: load }
}

export function useOwnerReminders(userId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!userId) { setLoading(false); return }
    const res = await sb(
      supabase.from('reminders')
        .select('*, pets (pet_name)')
        .eq('user_id', userId)
        .eq('is_sent', false)
        .order('due_date', { ascending: true }),
      []
    )
    setData(res)
    setLoading(false)
  }, [userId])

  useEffect(() => { if (sessionReady && userId) load() }, [sessionReady, userId, load])
  useLive(load, !!(sessionReady && userId))
  return { data, loading, refresh: load }
}

// ════════════════════════════════════════════════════════════════
// VET HOOKS
// ════════════════════════════════════════════════════════════════

export function useVetSchedule(vetId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!vetId) { setLoading(false); return }
    const todayStart = todayStr() + 'T00:00:00'
    const todayEnd   = todayStr() + 'T23:59:59'
    const res = await sb(
      supabase.from('appointments')
        .select(`
          *,
          pets (id, pet_name, species, breed, weight, allergies),
          owner:pets (owner:owner_id (name, phone)),
          services (service_name, price)
        `)
        .eq('vet_id', vetId)
        .gte('appointment_date', todayStart)
        .lte('appointment_date', todayEnd)
        .order('appointment_date', { ascending: true }),
      DEMO_APPOINTMENTS.slice(0, 5).map((a, i) => ({
        id: a.id || i + 1,
        appointment_date: todayStr() + 'T' + (a.time || '09:00'),
        status: a.status || 'confirmed',
        room: a.room || 'Room ' + (i + 1),
        service_name: a.service || 'Consultation',
        pets: { id: i + 1, pet_name: a.pet_name || 'Patient', species: 'Dog', breed: '', weight: 0, allergies: '' },
        owner: { name: a.owner || 'Owner', phone: '' },
        services: { service_name: a.service || 'Consultation', price: 500 },
      }))
    )
    setData(res)
    setLoading(false)
  }, [vetId])

  useEffect(() => { if (sessionReady && vetId) load() }, [sessionReady, vetId, load])
  useLive(load, !!(sessionReady && vetId))
  return { data, loading, refresh: load }
}

export function useVetPatients(vetId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!vetId) { setLoading(false); return }
    const appts = await sb(
      supabase.from('appointments')
        .select('pet_id, appointment_date, pets (*, owner:owner_id (name, phone))')
        .eq('vet_id', vetId)
        .not('pet_id', 'is', null)
        .order('appointment_date', { ascending: false }),
      []
    )
    const seen = new Set()
    const pets = []
    for (const a of appts) {
      if (!seen.has(a.pet_id) && a.pets) {
        seen.add(a.pet_id)
        pets.push({
          ...a.pets,
          last_visit: a.appointment_date,
        })
      }
    }
    setData(pets.length ? pets : DEMO_PETS)
    setLoading(false)
  }, [vetId])

  useEffect(() => { if (sessionReady && vetId) load() }, [sessionReady, vetId, load])
  useLive(load, !!(sessionReady && vetId))
  return { data, loading, refresh: load }
}

export function useVetMedicalRecords(vetId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!vetId) { setLoading(false); return }
    const res = await sb(
      supabase.from('medical_records')
        .select('*, pets (pet_name, species)')
        .eq('vet_id', vetId)
        .order('visit_date', { ascending: false })
        .limit(50),
      DEMO_RECORDS
    )
    setData(res)
    setLoading(false)
  }, [vetId])

  useEffect(() => { if (sessionReady && vetId) load() }, [sessionReady, vetId, load])
  useLive(load, !!(sessionReady && vetId))
  return { data, loading, refresh: load }
}

export function useVetLabResults(vetId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!vetId) { setLoading(false); return }
    const res = await sb(
      supabase.from('lab_results')
        .select('*, pets (pet_name)')
        .eq('vet_id', vetId)
        .order('test_date', { ascending: false }),
      []
    )
    setData(res)
    setLoading(false)
  }, [vetId])

  useEffect(() => { if (sessionReady && vetId) load() }, [sessionReady, vetId, load])
  useLive(load, !!(sessionReady && vetId))
  return { data, loading, refresh: load }
}

export function useVetPrescriptions(vetId) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!vetId) { setLoading(false); return }
    const res = await sb(
      supabase.from('prescriptions')
        .select('*, pets (pet_name, species)')
        .eq('vet_id', vetId)
        .order('created_at', { ascending: false }),
      []
    )
    setData(res)
    setLoading(false)
  }, [vetId])

  useEffect(() => { if (sessionReady && vetId) load() }, [sessionReady, vetId, load])
  useLive(load, !!(sessionReady && vetId))
  return { data, loading, refresh: load }
}

// ════════════════════════════════════════════════════════════════
// RECEPTION HOOKS
// ════════════════════════════════════════════════════════════════

export function useQueue() {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const todayStart = todayStr() + 'T00:00:00'
    const todayEnd   = todayStr() + 'T23:59:59'
    const res = await sb(
      supabase.from('appointments')
        .select(`
          *,
          pets (pet_name, species),
          vet:vet_id (name)
        `)
        .gte('appointment_date', todayStart)
        .lte('appointment_date', todayEnd)
        .in('status', ['pending','confirmed','in_progress'])
        .order('appointment_date', { ascending: true }),
      DEMO_QUEUE
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!sessionReady) { setLoading(true); return }
    load()
  }, [sessionReady, load])

  // Real-time subscription
  useEffect(() => {
    if (!sessionReady) return
    const channel = supabase.channel('queue-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => { load() })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [sessionReady, load])

  useLive(load, sessionReady)
  return { data, loading, refresh: load }
}

export function useAllAppointments(limit = 100) {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('appointments')
        .select(`
          *,
          pets (pet_name, species),
          vet:vet_id (name),
          services (service_name, price)
        `)
        .order('appointment_date', { ascending: false })
        .limit(limit),
      DEMO_APPOINTMENTS.map(a => ({
        ...a,
        appointment_date: a.date + 'T' + a.time,
        pets:     { pet_name: a.pet_name, species: 'Dog' },
        vet:      { name: a.vet },
        services: { service_name: a.service, price: 500 },
      }))
    )
    setData(res)
    setLoading(false)
  }, [limit])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading, refresh: load }
}

export function useAllVets() {
  const { sessionReady } = useApp()
  const [data, setData]   = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('users')
        .select('id, name, email')
        .in('role', ['vet', 'admin'])
        .eq('is_active', true)
        .order('name'),
      []
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading }
}

// ════════════════════════════════════════════════════════════════
// ADMIN HOOKS
// ════════════════════════════════════════════════════════════════

export function useAdminAnalytics() {
  const { sessionReady } = useApp()
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const [petsR, apptsR, usersR, paymentsR] = await Promise.all([
        supabase.from('pets').select('id', { count: 'exact', head: true }),
        supabase.from('appointments').select('id, status', { count: 'exact' }),
        supabase.from('users').select('id, role'),
        supabase.from('payments').select('total_amount, status'),
      ])

      const revenue = (paymentsR.data || [])
        .filter(p => p.status === 'paid')
        .reduce((s, p) => s + (Number(p.total_amount) || 0), 0)
      const outstanding = (paymentsR.data || [])
        .filter(p => p.status === 'pending')
        .reduce((s, p) => s + (Number(p.total_amount) || 0), 0)

      const roles = (usersR.data || []).reduce((acc, u) => {
        acc[u.role] = (acc[u.role] || 0) + 1; return acc
      }, {})

      const apptsByStatus = (apptsR.data || []).reduce((acc, a) => {
        acc[a.status] = (acc[a.status] || 0) + 1; return acc
      }, {})

      setStats({
        pets:         petsR.count             || 0,
        appointments: apptsR.count            || 0,
        users:        (usersR.data||[]).length || 0,
        revenue,
        outstanding,
        roles,
        apptsByStatus,
      })
    } catch (e) {
      console.warn('Analytics fallback', e?.message)
      setStats({ pets: 0, appointments: 0, users: 4, revenue: 0, outstanding: 0, roles: {}, apptsByStatus: {} })
    }
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { stats, loading, refresh: load }
}

export function useAdminUsers() {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      []
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading, refresh: load }
}

export function useAdminPets() {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('pets')
        .select('*, owner:owner_id (name, email)')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      DEMO_PETS.map(p => ({ ...p, owner: { name: p.owner_name, email: '' } }))
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading, refresh: load }
}

export function useAdminPayments() {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('payments')
        .select('*, user:user_id (name), payment_items (*)')
        .order('created_at', { ascending: false })
        .limit(100),
      DEMO_INVOICES.map(inv => ({
        ...inv,
        total_amount: inv.amount_total || inv.total || 0,
        user: { name: inv.client || 'Client' },
        payment_items: [],
      }))
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading, refresh: load }
}

export function useAdminServices() {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('services').select('*').order('category').order('service_name'),
      DEMO_SERVICES.map(s => ({
        id: s.id, service_name: s.name, description: s.desc || '',
        price: s.price, duration_minutes: 30, category: s.category, icon: s.icon, is_active: true,
      }))
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading, refresh: load }
}

export function useAdminBlogPosts() {
  const { sessionReady } = useApp()
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await sb(
      supabase.from('blog_posts')
        .select('*, author:author_id (name)')
        .order('created_at', { ascending: false }),
      []
    )
    setData(res)
    setLoading(false)
  }, [])

  useEffect(() => { if (sessionReady) load() }, [sessionReady, load])
  useLive(load, !!(sessionReady))
  return { data, loading, refresh: load }
}

// ════════════════════════════════════════════════════════════════
// MUTATION HELPERS
// ════════════════════════════════════════════════════════════════

export async function addPet(data) {
  try {
    const { data: r, error } = await supabase.from('pets').insert(data).select().single()
    if (!error) return { success: true, data: r }
    return { success: false, error: error.message }
  } catch (_) {
    return { success: true, data: { ...data, id: Date.now(), _local: true } }
  }
}

export async function updatePet(id, data) {
  try {
    const { data: r, error } = await supabase.from('pets').update(data).eq('id', id).select().single()
    if (!error) return { success: true, data: r }
    return { success: false, error: error.message }
  } catch (_) {
    return { success: true, _local: true }
  }
}

// Fixed: appointment_date is a timestamptz, created_by is owner FK
export async function bookAppointment({ pet_id, service_id, date, time, notes, created_by }) {
  try {
    const appointment_date = date && time
      ? `${date}T${time}:00`
      : date
        ? `${date}T09:00:00`
        : new Date().toISOString()
    const payload = {
      pet_id:           Number(pet_id),
      service_id:       service_id ? Number(service_id) : null,
      appointment_date,
      notes:            notes || null,
      status:           'pending',
      created_by:       created_by || null,
    }
    const { data: r, error } = await supabase.from('appointments').insert(payload).select().single()
    if (!error) return { success: true, data: r }
    return { success: false, error: error.message }
  } catch (e) {
    return { success: false, error: e.message }
  }
}

export async function updateAppointmentStatus(id, status) {
  try {
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id)
    return { success: !error, error: error?.message }
  } catch (_) {
    return { success: true }
  }
}

export async function addMedicalRecord(data) {
  const payload = { ...data }
  if (payload.followup_date) { payload.follow_up_date = payload.followup_date; delete payload.followup_date }
  try {
    const { data: r, error } = await supabase.from('medical_records').insert(payload).select().single()
    if (!error) return { success: true, data: r }
    return { success: false, error: error.message }
  } catch (e) {
    return { success: false, error: e.message }
  }
}

export async function addVaccination(data) {
  try {
    const { data: r, error } = await supabase.from('vaccinations').insert(data).select().single()
    if (!error) return { success: true, data: r }
    return { success: false, error: error.message }
  } catch (e) {
    return { success: false, error: e.message }
  }
}

export async function createPayment(data, items = []) {
  try {
    const { data: pay, error } = await supabase.from('payments').insert(data).select().single()
    if (error) return { success: false, error: error.message }
    if (items.length) {
      await supabase.from('payment_items').insert(items.map(it => ({ ...it, payment_id: pay.id })))
    }
    return { success: true, data: pay }
  } catch (e) {
    return { success: false, error: e.message }
  }
}

export async function markPaymentPaid(id, method) {
  try {
    const { error } = await supabase.from('payments')
      .update({ status: 'paid', payment_method: method, paid_at: new Date().toISOString() })
      .eq('id', id)
    return { success: !error, error: error?.message }
  } catch (_) {
    return { success: true }
  }
}

export async function saveBlogPost(data) {
  try {
    const { data: r, error } = data.id
      ? await supabase.from('blog_posts').update(data).eq('id', data.id).select().single()
      : await supabase.from('blog_posts').insert(data).select().single()
    if (!error) return { success: true, data: r }
    return { success: false, error: error.message }
  } catch (_) {
    return { success: true, _local: true }
  }
}

export async function updateService(id, data) {
  try {
    const { error } = await supabase.from('services').update(data).eq('id', id)
    return { success: !error, error: error?.message }
  } catch (_) {
    return { success: true }
  }
}

export async function updateUser(id, data) {
  try {
    const { error } = await supabase.from('users').update(data).eq('id', id)
    return { success: !error, error: error?.message }
  } catch (_) {
    return { success: true }
  }
}
