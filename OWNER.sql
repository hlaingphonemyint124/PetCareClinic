-- Run once in Supabase > SQL Editor
-- Signed-in users may upload their own profile photo
drop policy if exists "avatar_upload" on storage.objects;
create policy "avatar_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'blog-covers' and (storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = auth.uid()::text);

-- Owners may cancel a visit, but not change anything else about it
create or replace function public.guard_owner_visit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.get_my_role() = 'owner' and (new.status <> 'cancelled' or old.status not in ('pending','confirmed')
     or (to_jsonb(new) - 'status' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'updated_at')) then
    raise exception 'You can only cancel an upcoming appointment';
  end if;
  return new;
end $$;
drop trigger if exists guard_owner_visit on public.appointments;
create trigger guard_owner_visit before update on public.appointments for each row execute function public.guard_owner_visit();
notify pgrst, 'reload schema';
