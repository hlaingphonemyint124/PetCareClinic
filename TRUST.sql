-- Run once in Supabase > SQL Editor
alter table public.users add column if not exists specialty text, add column if not exists education text,
  add column if not exists experience text, add column if not exists work_days text;

create or replace function public.public_vets()
returns table (id uuid, name text, avatar_url text, specialty text, education text, experience text, work_days text)
language sql security definer set search_path = public stable as
$$ select id, name, avatar_url, specialty, education, experience, work_days from users
   where role = 'vet' and coalesce(is_active, true) order by name $$;

create or replace function public.booked_slots(p_vet uuid, p_day date) returns setof timestamptz
language sql security definer set search_path = public stable as
$$ select appointment_date from appointments where vet_id = p_vet and status <> 'cancelled'
   and (appointment_date at time zone 'Asia/Yangon')::date = p_day $$;
grant execute on function public.public_vets(), public.booked_slots(uuid, date) to anon, authenticated;

-- Owners can only request pending visits for their own pets
drop policy if exists "appts_insert_owner" on public.appointments;
create policy "appts_insert_owner" on public.appointments for insert with check (
  status = 'pending' and exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid()));

create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) <= 100),
  email text not null check (char_length(email) <= 150),
  subject text not null check (char_length(subject) <= 100),
  message text not null check (char_length(message) <= 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now());
alter table public.contact_messages enable row level security;
drop policy if exists "contact_send" on public.contact_messages;
create policy "contact_send" on public.contact_messages for insert with check (is_read = false);
drop policy if exists "contact_staff" on public.contact_messages;
create policy "contact_staff" on public.contact_messages for all
  using (public.get_my_role() in ('admin','receptionist')) with check (public.get_my_role() in ('admin','receptionist'));

do $$ begin alter publication supabase_realtime add table public.contact_messages;
exception when duplicate_object then null; end $$;

-- One booking per doctor per time. Skipped if old data already has clashes.
do $$ begin
  create unique index if not exists one_booking_per_slot on public.appointments (vet_id, appointment_date) where status <> 'cancelled';
exception when unique_violation then raise notice 'Existing double bookings found: cancel them, then run this again.'; end $$;
notify pgrst, 'reload schema';
