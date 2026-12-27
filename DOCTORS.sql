-- Run once in Supabase > SQL Editor (after TRUST.sql)
alter table public.users add column if not exists is_available boolean not null default true,
  add column if not exists show_on_site boolean not null default true;

drop function if exists public.public_vets();
create function public.public_vets()
returns table (id uuid, name text, avatar_url text, specialty text, education text, experience text, work_days text, is_available boolean)
language sql security definer set search_path = public stable as
$$ select id, name, avatar_url, specialty, education, experience, work_days, is_available from users
   where role = 'vet' and show_on_site and coalesce(is_active, true) order by name $$;
grant execute on function public.public_vets() to anon, authenticated;

-- No new bookings for a doctor who is not accepting them
drop policy if exists "appts_insert_owner" on public.appointments;
create policy "appts_insert_owner" on public.appointments for insert with check (
  status = 'pending'
  and exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  and vet_id in (select v.id from public.public_vets() v where v.is_available));

do $$ begin alter publication supabase_realtime add table public.users;
exception when duplicate_object then null; end $$;
notify pgrst, 'reload schema';
