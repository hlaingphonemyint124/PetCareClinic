-- Run once in Supabase > SQL Editor.
-- 1. Public signups are always pet owners.
create or replace function handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id,name,email,role,phone,is_active)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)), new.email, 'owner', new.raw_user_meta_data->>'phone', true)
  on conflict (id) do nothing;
  return new;
end $$;

-- 2. Only admins can assign roles.
create or replace function guard_role() returns trigger language plpgsql security definer as $$
begin
  if auth.uid() is not null and coalesce(get_my_role(),'') <> 'admin'
     and new.role is distinct from (case when tg_op='UPDATE' then old.role else 'owner' end) then
    raise exception 'Only an admin can change roles';
  end if;
  return new;
end $$;
drop trigger if exists guard_role on public.users;
create trigger guard_role before insert or update on public.users for each row execute procedure guard_role();

-- 3. Demo roles.
update public.users set role = case email
  when 'admin@mingalarpetclinic.com' then 'admin'
  when 'htetaung@mingalarpetclinic.com' then 'vet'
  when 'eiphyu@mingalarpetclinic.com' then 'receptionist'
  else 'owner' end
where email in ('admin@mingalarpetclinic.com','htetaung@mingalarpetclinic.com','eiphyu@mingalarpetclinic.com','kyawzin@petowner.com');

-- Check: all 4 rows should show id_matches = true
select u.email, u.role, (a.id = u.id) as id_matches from public.users u join auth.users a on a.email = u.email;
