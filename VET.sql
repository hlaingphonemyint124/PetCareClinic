-- Run once in Supabase > SQL Editor: lets vets add and delete patients
drop policy if exists "pets_insert_vet" on public.pets;
create policy "pets_insert_vet" on public.pets for insert with check (public.get_my_role() = 'vet');
drop policy if exists "pets_delete_vet" on public.pets;
create policy "pets_delete_vet" on public.pets for delete using (public.get_my_role() = 'vet');
notify pgrst, 'reload schema';
