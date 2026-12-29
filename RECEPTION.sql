-- Run once in Supabase > SQL Editor
alter table public.appointments add column if not exists checked_in_at timestamptz;

-- Reception manages customer records only (never staff accounts)
drop policy if exists "reception_customers" on public.users;
create policy "reception_customers" on public.users for all
  using (public.get_my_role() = 'receptionist' and role = 'owner')
  with check (public.get_my_role() = 'receptionist' and role = 'owner');

drop policy if exists "reception_pets" on public.pets;
create policy "reception_pets" on public.pets for all
  using (public.get_my_role() = 'receptionist') with check (public.get_my_role() = 'receptionist');
notify pgrst, 'reload schema';
