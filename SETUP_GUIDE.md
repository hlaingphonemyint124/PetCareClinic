# Mingalar Pet Clinic — Real Account Setup Guide

## 4 Real Accounts

| Role          | Email                              | Password              | Dashboard                 |
|---------------|------------------------------------|-----------------------|---------------------------|
| Admin         | admin@mingalarpetclinic.com        | Mingalar@Admin2026    | /dashboard/admin          |
| Veterinarian  | htetaung@mingalarpetclinic.com     | Mingalar@Vet2026      | /dashboard/vet            |
| Receptionist  | eiphyu@mingalarpetclinic.com       | Mingalar@Rec2026      | /dashboard/reception      |
| Pet Owner     | kyawzin@petowner.com               | Mingalar@Owner2026    | /dashboard/owner          |

## Setup Steps

### 1. Run SQL Schema
Go to [Supabase SQL Editor](https://supabase.com/dashboard/project/edvmdakmncreoflgilre/sql)
and run the full contents of `SUPABASE_SETUP.sql`.

### 2. Create Auth Users
Go to **Authentication → Users** and create these 4 users with
the emails + passwords from the table above.

Or use the Supabase CLI:
```bash
supabase auth admin create-user \
  --email admin@mingalarpetclinic.com \
  --password 'Mingalar@Admin2026' \
  --user-metadata '{"name":"Admin Thida","role":"admin"}'
```

Repeat for each account.

### 3. The trigger auto-creates their `users` row
The SQL trigger `on_auth_user_created` will insert a row in the
`public.users` table with the correct role automatically.

If it doesn't fire, manually insert:
```sql
INSERT INTO public.users (id, email, name, role, phone, avatar)
VALUES
  ('<admin-uuid>',   'admin@mingalarpetclinic.com',   'Admin Thida',        'admin',        '09-111-22222', 'AT'),
  ('<vet-uuid>',     'htetaung@mingalarpetclinic.com', 'Dr. Htet Aung Kyaw','vet',          '09-111-33333', 'HA'),
  ('<rec-uuid>',     'eiphyu@mingalarpetclinic.com',   'Ma Ei Phyu',        'receptionist', '09-111-44444', 'EP'),
  ('<owner-uuid>',   'kyawzin@petowner.com',           'Kyaw Zin',          'owner',        '09-981-234567','KZ');
```

### 4. Offline / Demo mode
If Supabase is unreachable, the app falls back to the same credentials
(hardcoded in `AppContext.jsx`) and uses local demo data. All dashboards
still work fully — data is just not persisted.

### 5. .env
Your `.env` is already configured:
```
VITE_SUPABASE_URL=https://edvmdakmncreoflgilre.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...
```

## What Each Dashboard Does (Real Data)

### 🐾 Owner Dashboard (`/dashboard/owner`)
- **Pets**: fetched from `pets` table (owner_id = me)
- **Appointments**: from `appointments` (owner_id = me)
- **Vaccinations**: from `vaccinations` via pet IDs
- **Book Appointment**: inserts into `appointments`

### 🩺 Vet Dashboard (`/dashboard/vet`)
- **Today's Schedule**: appointments where vet_id = me, date = today
- **Add Medical Record**: inserts into `medical_records`, marks appointment completed
- **Prescription pad**: print-ready Rx form
- **Lab results**: view CBC data

### 🎫 Reception Dashboard (`/dashboard/reception`)
- **Live Queue**: appointments today, sortable/searchable
- **Check In**: updates appointment status to `in-progress`
- **Walk-in**: creates new appointment record
- **Invoices**: view completed appointments, generate invoice PDFs

### 👑 Admin Dashboard (`/dashboard/admin`)
- **Analytics**: real counts from all tables via `useAdminAnalytics`
- **Users**: full CRUD on `users` table
- **Pets**: read-only view of all pets
- **Appointments**: full appointment log
- **Payments**: all payment records
- **Services**: manage service catalogue
- **Blog**: manage blog posts
