-- Run once in Supabase > SQL Editor (after TRUST.sql and DOCTORS.sql)
drop policy if exists "pay_admin_all" on public.payments;
create policy "pay_admin_all" on public.payments for all
  using (public.get_my_role() = 'admin') with check (public.get_my_role() = 'admin');
notify pgrst, 'reload schema';

create or replace function public.set_paid_at() returns trigger language plpgsql as $$
begin
  if new.status = 'paid' and new.paid_at is null then new.paid_at := now(); end if;
  return new;
end $$;
drop trigger if exists set_paid_at on public.payments;
create trigger set_paid_at before insert or update on public.payments for each row execute function public.set_paid_at();
