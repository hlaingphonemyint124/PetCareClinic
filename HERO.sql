-- Run once in Supabase > SQL Editor
create table if not exists public.site_hero (
  id int primary key check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_hero enable row level security;
drop policy if exists "hero_read" on public.site_hero;
create policy "hero_read" on public.site_hero for select using (true);
drop policy if exists "hero_admin" on public.site_hero;
create policy "hero_admin" on public.site_hero for all
  using (public.get_my_role() = 'admin') with check (public.get_my_role() = 'admin');
do $$ begin
  alter publication supabase_realtime add table public.site_hero;
exception when duplicate_object then null; end $$;
notify pgrst, 'reload schema';
