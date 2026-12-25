-- ================================================================
-- MINGALAR PET CLINIC — COMPLETE DATABASE SETUP
-- ================================================================
-- ONE FILE. PASTE ALL INTO SUPABASE SQL EDITOR → RUN.
-- Covers: schema, RLS, triggers, views, seeds, 4 user accounts.
-- Safe to re-run (drops everything first).
-- ================================================================

-- ── STEP 1: DROP EVERYTHING ──────────────────────────────────────
drop trigger if exists on_auth_user_created        on auth.users;
drop trigger if exists trg_users_updated           on users;
drop trigger if exists trg_pets_updated            on pets;
drop trigger if exists trg_appointments_updated    on appointments;
drop trigger if exists trg_medical_records_updated on medical_records;
drop trigger if exists trg_blog_posts_updated      on blog_posts;
drop trigger if exists trg_generate_invoice        on payments;

do $$ declare r record;
begin
  for r in (select schemaname,tablename,policyname from pg_policies where schemaname='public') loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

drop view if exists upcoming_vaccinations  cascade;
drop view if exists todays_schedule        cascade;
drop view if exists monthly_revenue        cascade;
drop view if exists pet_health_overview    cascade;
drop function if exists update_updated_at()        cascade;
drop function if exists generate_invoice_number()  cascade;
drop function if exists handle_new_user()          cascade;
drop function if exists get_my_role()              cascade;

drop table if exists queue           cascade;
drop table if exists reminders       cascade;
drop table if exists payment_items   cascade;
drop table if exists payments        cascade;
drop table if exists prescriptions   cascade;
drop table if exists lab_results     cascade;
drop table if exists vaccinations    cascade;
drop table if exists medical_records cascade;
drop table if exists appointments    cascade;
drop table if exists blog_posts      cascade;
drop table if exists pets            cascade;
drop table if exists services        cascade;
drop table if exists users           cascade;

create extension if not exists "pgcrypto";

-- ── STEP 2: TABLES ───────────────────────────────────────────────
create table users (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text unique not null,
  role       text not null default 'owner'
               check (role in ('owner','vet','receptionist','admin')),
  phone      text,
  avatar_url text,
  is_active  boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table pets (
  id         bigint generated always as identity primary key,
  owner_id   uuid references users(id) on delete cascade,
  pet_name   text not null,
  species    text check (species in ('Dog','Cat','Rabbit','Bird','Reptile','Hamster','Other')),
  breed      text,
  gender     text check (gender in ('Male','Female','Unknown')),
  birth_date date,
  weight     numeric(6,2),
  allergies  text,
  microchip  text,
  color      text,
  photo_url  text,
  notes      text,
  is_active  boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table services (
  id               bigint generated always as identity primary key,
  service_name     text not null,
  description      text,
  price            numeric(10,2) not null,
  duration_minutes int,
  category         text check (category in (
    'consultation','vaccination','diagnostics','surgery',
    'dental','grooming','boarding','emergency','other'
  )),
  icon       text default '🩺',
  is_active  boolean default true,
  created_at timestamptz default now()
);

create table appointments (
  id               bigint generated always as identity primary key,
  pet_id           bigint references pets(id) on delete cascade,
  vet_id           uuid references users(id) on delete set null,
  service_id       bigint references services(id) on delete set null,
  service_name     text,
  appointment_date timestamptz not null,
  duration_minutes int default 30,
  status           text default 'pending'
                     check (status in ('pending','confirmed','in_progress','completed','cancelled','no_show')),
  room       text,
  notes      text,
  created_by uuid references users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table medical_records (
  id             bigint generated always as identity primary key,
  pet_id         bigint references pets(id) on delete cascade,
  vet_id         uuid references users(id) on delete set null,
  appointment_id bigint references appointments(id) on delete set null,
  complaint      text,
  diagnosis      text not null,
  treatment      text,
  prescription   text,
  notes          text,
  visit_date     date not null default current_date,
  follow_up_date date,
  fee            numeric(10,2),
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

create table vaccinations (
  id                bigint generated always as identity primary key,
  pet_id            bigint references pets(id) on delete cascade,
  vet_id            uuid references users(id) on delete set null,
  appointment_id    bigint references appointments(id) on delete set null,
  vaccine_name      text not null,
  administered_date date not null,
  next_due_date     date,
  batch_number      text,
  manufacturer      text,
  route             text default 'subcutaneous',
  site              text,
  certificate_id    text unique default (
    'CERT-' || to_char(now(),'YYYY') || '-' || lpad(floor(random()*99999)::text,5,'0')
  ),
  created_at timestamptz default now()
);

create table payments (
  id             bigint generated always as identity primary key,
  appointment_id bigint references appointments(id) on delete set null,
  user_id        uuid references users(id) on delete set null,
  subtotal       numeric(10,2) not null default 0,
  tax_amount     numeric(10,2) not null default 0,
  discount       numeric(10,2) not null default 0,
  total_amount   numeric(10,2) not null,
  status         text default 'pending'
                   check (status in ('pending','paid','partial','refunded','void')),
  payment_method text check (payment_method in ('cash','card','qr','transfer','insurance')),
  invoice_number text unique,
  notes          text,
  paid_at        timestamptz,
  created_at     timestamptz default now()
);

create table payment_items (
  id          bigint generated always as identity primary key,
  payment_id  bigint references payments(id) on delete cascade,
  description text not null,
  quantity    int not null default 1,
  unit_price  numeric(10,2) not null,
  total       numeric(10,2) generated always as (quantity * unit_price) stored
);

create table lab_results (
  id             bigint generated always as identity primary key,
  pet_id         bigint references pets(id) on delete cascade,
  vet_id         uuid references users(id) on delete set null,
  appointment_id bigint references appointments(id) on delete set null,
  test_type      text not null,
  result_data    jsonb,
  interpretation text,
  status         text default 'pending'
                   check (status in ('normal','abnormal','critical','pending')),
  test_date  date not null default current_date,
  created_at timestamptz default now()
);

create table prescriptions (
  id             bigint generated always as identity primary key,
  pet_id         bigint references pets(id) on delete cascade,
  vet_id         uuid references users(id) on delete set null,
  appointment_id bigint references appointments(id) on delete set null,
  rx_number      text unique,
  medications    jsonb not null default '[]',
  instructions   text,
  refills        int default 0,
  is_active      boolean default true,
  created_at     timestamptz default now()
);

create table blog_posts (
  id           bigint generated always as identity primary key,
  title        text not null,
  slug         text unique,
  content      text,
  excerpt      text,
  category     text,
  tags         text[],
  emoji        text default '📝',
  author_id    uuid references users(id) on delete set null,
  is_published boolean default false,
  published_at timestamptz,
  read_time    text,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

create table reminders (
  id         bigint generated always as identity primary key,
  user_id    uuid references users(id) on delete cascade,
  pet_id     bigint references pets(id) on delete cascade,
  type       text check (type in ('vaccine','appointment','checkup','medication','grooming')),
  title      text not null,
  message    text,
  due_date   date not null,
  is_sent    boolean default false,
  created_at timestamptz default now()
);

create table queue (
  id             bigint generated always as identity primary key,
  appointment_id bigint references appointments(id) on delete cascade,
  queue_number   int,
  status         text default 'waiting'
                   check (status in ('waiting','in-room','completed','skipped')),
  priority       text default 'normal'
                   check (priority in ('normal','urgent','emergency')),
  checked_in_at  timestamptz default now(),
  room           text,
  created_at     timestamptz default now()
);

-- ── STEP 3: INDEXES ──────────────────────────────────────────────
create index idx_pets_owner     on pets(owner_id);
create index idx_appts_pet      on appointments(pet_id);
create index idx_appts_vet      on appointments(vet_id);
create index idx_appts_date     on appointments(appointment_date);
create index idx_appts_status   on appointments(status);
create index idx_records_pet    on medical_records(pet_id);
create index idx_vaccines_pet   on vaccinations(pet_id);
create index idx_vaccines_due   on vaccinations(next_due_date);
create index idx_payments_user  on payments(user_id);
create index idx_blog_published on blog_posts(is_published, published_at desc);

-- ── STEP 4: FUNCTIONS ────────────────────────────────────────────
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- get_my_role: used by all RLS policies — reads from users table
create or replace function get_my_role()
returns text language sql security definer stable as $$
  select role from users where id = auth.uid();
$$;

create or replace function generate_invoice_number()
returns trigger language plpgsql as $$
begin
  if new.invoice_number is null then
    new.invoice_number := 'INV-' || to_char(now(),'YYYY') || '-' ||
      lpad((select coalesce(max(id),0)+1 from payments)::text,4,'0');
  end if;
  return new;
end; $$;

-- handle_new_user: fires when an auth user is created in Supabase Auth dashboard.
-- Reads role and name from user_metadata if supplied; otherwise defaults to 'owner'.
-- Never blocks signup — exception is caught and warned.
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  v_role text;
  v_name text;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role','owner');
  if v_role not in ('owner','vet','receptionist','admin') then v_role := 'owner'; end if;
  v_name := coalesce(nullif(trim(new.raw_user_meta_data->>'name'),''), split_part(new.email,'@',1));

  insert into public.users (id, name, email, role, phone, is_active)
  values (new.id, v_name, new.email, v_role, new.raw_user_meta_data->>'phone', true)
  on conflict (id) do update set
    name = excluded.name, email = excluded.email, updated_at = now();
  return new;
exception when others then
  raise warning '[handle_new_user] % : %', new.email, sqlerrm;
  return new;
end; $$;

-- ── STEP 5: TRIGGERS ─────────────────────────────────────────────
create trigger trg_users_updated           before update on users            for each row execute procedure update_updated_at();
create trigger trg_pets_updated            before update on pets             for each row execute procedure update_updated_at();
create trigger trg_appointments_updated    before update on appointments     for each row execute procedure update_updated_at();
create trigger trg_medical_records_updated before update on medical_records  for each row execute procedure update_updated_at();
create trigger trg_blog_posts_updated      before update on blog_posts       for each row execute procedure update_updated_at();
create trigger trg_generate_invoice        before insert on payments         for each row execute procedure generate_invoice_number();
create trigger on_auth_user_created        after  insert on auth.users       for each row execute procedure handle_new_user();

-- ── STEP 6: ROW LEVEL SECURITY ───────────────────────────────────
alter table users           enable row level security;
alter table pets            enable row level security;
alter table services        enable row level security;
alter table appointments    enable row level security;
alter table medical_records enable row level security;
alter table vaccinations    enable row level security;
alter table payments        enable row level security;
alter table payment_items   enable row level security;
alter table lab_results     enable row level security;
alter table prescriptions   enable row level security;
alter table blog_posts      enable row level security;
alter table reminders       enable row level security;
alter table queue           enable row level security;

grant usage  on schema public to anon, authenticated;
grant all    on all tables    in schema public to authenticated;
grant all    on all sequences in schema public to authenticated;

-- USERS: own row + staff can read all + admin can do everything
create policy "users_select_own"   on users for select  using (id = auth.uid());
create policy "users_insert_own"   on users for insert  with check (id = auth.uid());
create policy "users_update_own"   on users for update  using (id = auth.uid());
create policy "users_select_staff" on users for select  using (get_my_role() in ('vet','admin','receptionist'));
create policy "users_all_admin"    on users for all     using (get_my_role() = 'admin') with check (get_my_role() = 'admin');

-- SERVICES: public read (needed for booking page), admin full control
create policy "services_select_all"  on services for select using (true);
create policy "services_all_admin"   on services for all    using (get_my_role() = 'admin') with check (get_my_role() = 'admin');

-- BLOG POSTS: published posts are public, vets can write, admin has full control
create policy "blog_select_published" on blog_posts for select using (is_published = true);
create policy "blog_select_staff"     on blog_posts for select using (get_my_role() in ('vet','admin'));
create policy "blog_insert_staff"     on blog_posts for insert with check (get_my_role() in ('vet','admin'));
create policy "blog_update_staff"     on blog_posts for update using (get_my_role() in ('vet','admin'));
create policy "blog_all_admin"        on blog_posts for all    using (get_my_role() = 'admin') with check (get_my_role() = 'admin');

-- PETS: owner CRUD on own pets, staff read/edit all, admin full
create policy "pets_select_own"   on pets for select using (owner_id = auth.uid());
create policy "pets_insert_own"   on pets for insert with check (owner_id = auth.uid());
create policy "pets_update_own"   on pets for update using (owner_id = auth.uid());
create policy "pets_delete_own"   on pets for delete using (owner_id = auth.uid());
create policy "pets_select_staff" on pets for select using (get_my_role() in ('vet','admin','receptionist'));
create policy "pets_update_staff" on pets for update using (get_my_role() in ('vet','admin','receptionist'));
create policy "pets_all_admin"    on pets for all    using (get_my_role() = 'admin') with check (get_my_role() = 'admin');

-- APPOINTMENTS: owner can see/book/cancel their pets' appointments, staff full
create policy "appts_select_owner" on appointments for select
  using (pet_id in (select id from pets where owner_id = auth.uid()));
create policy "appts_insert_owner" on appointments for insert
  with check (pet_id in (select id from pets where owner_id = auth.uid()));
create policy "appts_update_owner" on appointments for update
  using (pet_id in (select id from pets where owner_id = auth.uid()) and status in ('pending','confirmed'));
create policy "appts_all_staff"    on appointments for all
  using (get_my_role() in ('vet','admin','receptionist'));

-- MEDICAL RECORDS: owner reads own pets' records, vet/admin full, receptionist read
create policy "records_select_owner" on medical_records for select
  using (pet_id in (select id from pets where owner_id = auth.uid()));
create policy "records_all_vet"      on medical_records for all using (get_my_role() in ('vet','admin'));
create policy "records_select_rec"   on medical_records for select using (get_my_role() = 'receptionist');

-- VACCINATIONS: owner reads own, staff full
create policy "vax_select_owner" on vaccinations for select
  using (pet_id in (select id from pets where owner_id = auth.uid()));
create policy "vax_all_staff"    on vaccinations for all
  using (get_my_role() in ('vet','admin','receptionist'));

-- PAYMENTS: owner reads own, admin/reception full
create policy "pay_select_owner" on payments      for select using (user_id = auth.uid());
create policy "pay_all_staff"    on payments      for all    using (get_my_role() in ('admin','receptionist'));
create policy "items_all_staff"  on payment_items for all    using (get_my_role() in ('admin','receptionist'));

-- LAB RESULTS: owner reads own, vet/admin full
create policy "lab_select_owner" on lab_results   for select
  using (pet_id in (select id from pets where owner_id = auth.uid()));
create policy "lab_all_vet"      on lab_results   for all using (get_my_role() in ('vet','admin'));

-- PRESCRIPTIONS: owner reads own, vet/admin full
create policy "rx_select_owner"  on prescriptions for select
  using (pet_id in (select id from pets where owner_id = auth.uid()));
create policy "rx_all_vet"       on prescriptions for all using (get_my_role() in ('vet','admin'));

-- REMINDERS: owner reads/inserts own, staff full
create policy "rem_select_own"   on reminders for select  using (user_id = auth.uid());
create policy "rem_insert_own"   on reminders for insert  with check (user_id = auth.uid());
create policy "rem_all_staff"    on reminders for all     using (get_my_role() in ('admin','vet'));

-- QUEUE: staff only
create policy "queue_all_staff"  on queue for all using (get_my_role() in ('vet','admin','receptionist'));

-- ── STEP 7: VIEWS ────────────────────────────────────────────────
create or replace view todays_schedule as
select
  a.id, a.appointment_date, a.status, a.room, a.service_name,
  p.pet_name, p.species,
  o.name  as owner_name, o.phone as owner_phone,
  vt.name as vet_name
from appointments a
join pets p  on p.id  = a.pet_id
join users o on o.id  = p.owner_id
left join users vt on vt.id = a.vet_id
where date(a.appointment_date at time zone 'Asia/Yangon') = current_date
order by a.appointment_date;

create or replace view monthly_revenue as
select
  date_trunc('month', created_at) as month,
  count(*) as invoice_count,
  sum(total_amount) filter (where status = 'paid')    as revenue,
  sum(total_amount) filter (where status = 'pending') as outstanding
from payments group by 1 order by 1 desc;

create or replace view upcoming_vaccinations as
select
  v.id, v.vaccine_name, v.next_due_date, v.certificate_id,
  p.pet_name, p.species,
  u.name  as owner_name, u.email as owner_email,
  (v.next_due_date - current_date) as days_until_due
from vaccinations v
join pets  p on p.id = v.pet_id
join users u on u.id = p.owner_id
where v.next_due_date between current_date - interval '7 days'
                          and current_date + interval '30 days'
order by v.next_due_date;

create or replace view pet_health_overview as
select
  p.id, p.pet_name, p.species, p.breed, p.weight,
  u.name  as owner_name, u.email as owner_email,
  (select max(visit_date) from medical_records where pet_id = p.id) as last_visit,
  (select count(*)        from medical_records where pet_id = p.id) as total_visits,
  (select count(*) from vaccinations where pet_id = p.id and next_due_date < current_date) as overdue_vaccines
from pets p join users u on u.id = p.owner_id
where p.is_active = true;

-- ── STEP 8: SEED SERVICES ────────────────────────────────────────
insert into services (service_name, description, price, duration_minutes, category, icon) values
  ('General Consultation',    'Full physical exam and wellness check',          500,   30, 'consultation','🩺'),
  ('Vaccination — Core',      'DHPP / FVRCP / Rabies with digital certificate', 350,   15, 'vaccination', '💉'),
  ('Vaccination — Lifestyle', 'Bordetella and Leptospirosis',                   250,   15, 'vaccination', '💉'),
  ('CBC Blood Panel',         'Complete blood count in-house',                  800,   60, 'diagnostics', '🔬'),
  ('Blood Chemistry Panel',   'Full metabolic panel',                          1200,   60, 'diagnostics', '🔬'),
  ('Digital X-Ray',           'Single radiographic view',                      1200,   30, 'diagnostics', '📡'),
  ('Ultrasound',              'Abdominal or cardiac imaging',                  1500,   45, 'diagnostics', '🖥️'),
  ('Dental Cleaning',         'Scaling and polishing under anesthesia',        1200,  150, 'dental',      '🦷'),
  ('Tooth Extraction',        'Per tooth simple extraction',                    800,   60, 'dental',      '🦷'),
  ('Grooming — Small',        'Bath, trim and nail for under 10 kg',            400,   60, 'grooming',    '✂️'),
  ('Grooming — Large',        'Bath, trim and nail for 10 kg and above',        700,  120, 'grooming',    '✂️'),
  ('Pet Boarding',            'Overnight supervised stay',                      600, 1440, 'boarding',    '🏨'),
  ('Emergency Consult',       '24/7 critical care surcharge',                  1500,   30, 'emergency',   '🚑'),
  ('Spay Surgery',            'Female sterilization',                          3500,  180, 'surgery',     '🏥'),
  ('Neuter Surgery',          'Male sterilization',                            2500,   90, 'surgery',     '🏥'),
  ('Soft Tissue Surgery',     'General soft tissue procedures',                8000,  240, 'surgery',     '🏥');

-- ── STEP 9: SEED BLOG POSTS ──────────────────────────────────────
insert into blog_posts (title, slug, excerpt, category, emoji, is_published, published_at, read_time) values
  ('10 Foods Your Dog Should Never Eat',        '10-foods-dogs-avoid',  'From chocolate to xylitol — everyday foods dangerous for dogs.',      'Nutrition', '🥗', true, now()-interval '4 months', '5 min'),
  ('The Complete Cat Vaccination Guide',         'cat-vaccination-guide','Everything about core and non-core vaccines for your feline friend.',  'Prevention','💉', true, now()-interval '3 months', '7 min'),
  ('How to Brush Your Pets Teeth at Home',       'pet-dental-home-care', 'Step-by-step dental routine your pet will actually tolerate.',         'Dental',    '🦷', true, now()-interval '2 months', '4 min'),
  ('Understanding Your Cats Sleep Patterns',     'cat-sleep-patterns',   'Cats sleep up to 16 hours. What is normal and what is not.',          'Wellness',  '😴', true, now()-interval '6 weeks',  '3 min'),
  ('Exercise Requirements for Different Breeds', 'dog-exercise-guide',   'How much exercise does your dog really need each day?',               'Exercise',  '🏃', true, now()-interval '1 month',  '6 min'),
  ('Pet First Aid What Every Owner Should Know', 'pet-first-aid-basics', 'Essential first aid skills that could save your pet.',                'First Aid', '🌡️',false, null,                       '8 min');

-- ── STEP 10: INSERT THE 4 CLINIC ACCOUNTS ────────────────────────
-- These UUIDs are your REAL Supabase Auth UUIDs from the previous setup.
-- They will be upserted so this is safe to re-run.
insert into users (id, name, email, role, phone, is_active) values
  ('856d326f-466d-4d76-b54c-6a4efa84dc8a', 'Admin Thida',         'admin@mingalarpetclinic.com',    'admin',        '09-111-22222',  true),
  ('db5455f3-17f1-4bef-afc5-8555a09f0208', 'Dr. Htet Aung Kyaw',  'htetaung@mingalarpetclinic.com', 'vet',          '09-111-33333',  true),
  ('02eea8ed-40ab-41c7-80be-d4dbee3823d9', 'Ma Ei Phyu',          'eiphyu@mingalarpetclinic.com',   'receptionist', '09-111-44444',  true),
  ('890717f6-3a53-4904-9c50-987294910396', 'Kyaw Zin',            'kyawzin@petowner.com',            'owner',        '09-981-234567', true)
on conflict (id) do update set
  name = excluded.name, role = excluded.role,
  phone = excluded.phone, is_active = excluded.is_active, updated_at = now();

-- ── STEP 11: SEED CLINICAL DATA ──────────────────────────────────
do $seed$
declare
  uid_admin uuid := '856d326f-466d-4d76-b54c-6a4efa84dc8a';
  uid_vet   uuid := 'db5455f3-17f1-4bef-afc5-8555a09f0208';
  uid_rec   uuid := '02eea8ed-40ab-41c7-80be-d4dbee3823d9';
  uid_owner uuid := '890717f6-3a53-4904-9c50-987294910396';

  buddy_id bigint; luna_id  bigint;
  svc_c bigint;  svc_v bigint;  svc_cbc bigint;  svc_d bigint;
  a1 bigint; a2 bigint; a3 bigint; a4 bigint; a5 bigint; a6 bigint;
  p1 bigint; p2 bigint; p3 bigint; p4 bigint; p5 bigint; p6 bigint;
begin
  select id into svc_c   from services where service_name='General Consultation'  limit 1;
  select id into svc_v   from services where service_name='Vaccination — Core'    limit 1;
  select id into svc_cbc from services where service_name='CBC Blood Panel'       limit 1;
  select id into svc_d   from services where service_name='Dental Cleaning'       limit 1;

  -- Pets
  insert into pets (owner_id,pet_name,species,breed,gender,birth_date,weight,allergies,notes,is_active) values
    (uid_owner,'Buddy','Dog','Golden Retriever','Male',  '2021-05-12',28.0,'None known',           'Friendly, energetic. Loves fetch. Microchip: 392-100-XXXXX',   true),
    (uid_owner,'Luna', 'Cat','Siamese',         'Female','2020-09-03', 4.2,'Penicillin allergy',   'Indoor cat. Shy with strangers. Hills z/d diet trial ongoing.', true);

  select id into buddy_id from pets where owner_id=uid_owner and pet_name='Buddy' limit 1;
  select id into luna_id  from pets where owner_id=uid_owner and pet_name='Luna'  limit 1;

  -- Future appointments (owner/vet dashboards)
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (buddy_id,uid_vet,svc_c,  'General Consultation', now()+interval '2 days 10 hours', 'confirmed','Room 3','Annual wellness checkup', uid_owner) returning id into a1;
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (luna_id, uid_vet,svc_v,  'Vaccination — Core',   now()+interval '5 days 14 hours', 'pending',  'Room 1','FVRCP booster overdue',   uid_owner) returning id into a2;

  -- Today (vet/reception queue)
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (buddy_id,uid_vet,svc_c,  'General Consultation', current_date+interval '9 hours',        'confirmed','Room 3','Morning checkup',   uid_owner);
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (luna_id, uid_vet,svc_cbc,'CBC Blood Panel',       current_date+interval '10 hours 30 min','confirmed','Room 2','Routine bloodwork', uid_owner);
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (buddy_id,uid_vet,svc_v,  'Vaccination — Core',   current_date+interval '14 hours',       'pending',  'Room 1','Annual vaccines',    uid_owner);

  -- Past (history, records, payments)
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (buddy_id,uid_vet,svc_cbc,'CBC Blood Panel',     now()-interval '30 days', 'completed','Room 3','Pre-surgical bloodwork',uid_owner) returning id into a3;
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (buddy_id,uid_vet,svc_v,  'Vaccination — Core',  now()-interval '90 days', 'completed','Room 2','DHPP annual booster',  uid_owner) returning id into a4;
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (luna_id, uid_vet,svc_c,  'General Consultation',now()-interval '60 days', 'completed','Room 1','Skin irritation',       uid_owner) returning id into a5;
  insert into appointments (pet_id,vet_id,service_id,service_name,appointment_date,status,room,notes,created_by) values
    (buddy_id,uid_vet,svc_d,  'Dental Cleaning',     now()-interval '180 days','completed','Room 5','Scale and polish',      uid_owner) returning id into a6;

  -- Medical records
  insert into medical_records (pet_id,vet_id,appointment_id,complaint,diagnosis,treatment,prescription,notes,visit_date,follow_up_date,fee) values
    (buddy_id,uid_vet,a3,
     'Annual wellness exam. Mild ear scratching 1 week.',
     'Routine Annual Wellness Exam + Mild Otitis Externa (Right Ear)',
     'Full exam. Ear flush and cytology. Blood drawn for CBC.',
     'Otomax ear drops 5 drops right ear BID x 7 days. Omega-3 supplement SID.',
     'All vitals normal. Weight 28 kg. Dental tartar grade 2 — cleaning recommended.',
     current_date-30, current_date+14, 1500.00),
    (buddy_id,uid_vet,a4,
     'Annual vaccination appointment.',
     'Vaccination Update — DHPP and Leptospirosis',
     'DHPP 4-in-1 booster SQ left shoulder. Leptospirosis SQ right shoulder.',
     'No medications. Next DHPP July 2026. Rabies booster overdue — schedule immediately.',
     'Microchip confirmed. Owner reminded about overdue Rabies.',
     current_date-90, current_date+275, 800.00),
    (buddy_id,uid_vet,a6,
     'Scheduled dental cleaning. Tartar grade 2-3 at last visit.',
     'Periodontal Disease Grade 2 — Dental Scaling and Polish',
     'Pre-anaesthetic bloodwork normal. Propofol induction, Isoflurane maintenance. No extractions needed.',
     'Meloxicam 1.5 mg/mL 1 mg/kg PO SID x 3 days. Chlorhexidine oral rinse BID x 7 days.',
     'Grade 2 gingivitis. No tooth mobility. Dental recheck in 6 months.',
     current_date-180, current_date+180, 3200.00),
    (luna_id,uid_vet,a5,
     'Excessive grooming and hair loss lower abdomen for 3 weeks.',
     'Feline Hypersensitivity Dermatitis — likely flea allergy',
     'Skin scraping negative for mites. Tape cytology eosinophils present.',
     'Prednisolone 5 mg SID x 5 d then EOD x 5 d. Revolution Plus topical monthly.',
     'PENICILLIN ALLERGY ON FILE — avoid all beta-lactams. Hills z/d 8 weeks. Recheck in 4 weeks.',
     current_date-60, current_date+28, 1800.00);

  -- Vaccinations
  insert into vaccinations (pet_id,vet_id,vaccine_name,administered_date,next_due_date,batch_number,manufacturer) values
    (buddy_id,uid_vet,'DHPP Combo',             '2025-07-05','2026-07-05','BN-2025-4421','Zoetis'),
    (buddy_id,uid_vet,'Leptospirosis 4-way',    '2025-07-05','2026-07-05','BN-2025-4422','Boehringer Ingelheim'),
    (buddy_id,uid_vet,'Rabies 3-year',           '2023-07-05','2026-01-05','BN-2023-1105','Merial'),
    (buddy_id,uid_vet,'Bordetella Kennel Cough','2025-09-12','2026-09-12','BN-2025-7732','Merck'),
    (buddy_id,uid_vet,'Canine Influenza H3N2',  '2025-01-10','2026-05-20','BN-2025-0110','Zoetis'),
    (luna_id, uid_vet,'FVRCP Feline 3-in-1',    '2025-02-14','2026-02-14','BN-2025-2201','Zoetis'),
    (luna_id, uid_vet,'Rabies 1-year feline',    '2025-08-20','2026-08-20','BN-2025-5510','Merial'),
    (luna_id, uid_vet,'FeLV Feline Leukemia',    '2025-02-14','2026-02-14','BN-2025-2202','Boehringer Ingelheim');

  -- Lab results
  insert into lab_results (pet_id,vet_id,appointment_id,test_type,result_data,interpretation,status,test_date) values
    (buddy_id,uid_vet,a3,'CBC + Chemistry Panel',
     '{"CBC":{"WBC":{"value":"8.2","unit":"K/uL","ref":"6.0-17.0","status":"normal"},"RBC":{"value":"6.4","unit":"M/uL","ref":"5.5-8.5","status":"normal"},"Hemoglobin":{"value":"14.2","unit":"g/dL","ref":"12.0-18.0","status":"normal"},"Hematocrit":{"value":"42","unit":"%","ref":"37-55","status":"normal"},"Platelets":{"value":"285","unit":"K/uL","ref":"200-500","status":"normal"},"Neutrophils":{"value":"74","unit":"%","ref":"60-77","status":"normal"},"Lymphocytes":{"value":"18","unit":"%","ref":"12-30","status":"normal"}},"Chemistry":{"ALT":{"value":"42","unit":"U/L","ref":"10-100","status":"normal"},"ALP":{"value":"88","unit":"U/L","ref":"23-212","status":"normal"},"BUN":{"value":"18","unit":"mg/dL","ref":"7-27","status":"normal"},"Creatinine":{"value":"0.9","unit":"mg/dL","ref":"0.5-1.8","status":"normal"},"Glucose":{"value":"98","unit":"mg/dL","ref":"70-138","status":"normal"}}}',
     'All CBC and chemistry within normal reference ranges. Pre-surgical clearance granted.',
     'normal', current_date-30);

  -- Prescriptions
  insert into prescriptions (pet_id,vet_id,appointment_id,rx_number,medications,instructions,refills) values
    (buddy_id,uid_vet,a3,'RX-2026-0001',
     '[{"drug":"Otomax Ear Drops","dose":"5 drops","frequency":"BID","duration":"7 days","route":"Right ear otic"},{"drug":"Omega-3 Supplement","dose":"1 capsule","frequency":"SID","duration":"Ongoing","route":"Oral with food"}]',
     'Clean ear before drops. Return if scratching persists after 7 days.',0),
    (luna_id,uid_vet,a5,'RX-2026-0002',
     '[{"drug":"Prednisolone 5mg","dose":"1 tablet","frequency":"SID x5d then EOD x5d","duration":"10 days total","route":"Oral with food"},{"drug":"Revolution Plus","dose":"1 pipette 2.5-5kg","frequency":"Monthly","duration":"Ongoing","route":"Topical"}]',
     'PENICILLIN ALLERGY — never give beta-lactams. Give prednisolone with food.',1);

  -- Payments
  insert into payments (appointment_id,user_id,subtotal,tax_amount,total_amount,status,payment_method,invoice_number,paid_at) values
    (a3,uid_owner,2330.00,163.10,2493.10,'paid','card','INV-2026-0001',now()-interval '30 days')  returning id into p1;
  insert into payments (appointment_id,user_id,subtotal,tax_amount,total_amount,status,payment_method,invoice_number,paid_at) values
    (a4,uid_owner, 800.00, 56.00, 856.00,'paid','qr',  'INV-2026-0002',now()-interval '90 days')  returning id into p2;
  insert into payments (appointment_id,user_id,subtotal,tax_amount,total_amount,status,payment_method,invoice_number,paid_at) values
    (a5,uid_owner,1800.00,126.00,1926.00,'paid','cash','INV-2026-0003',now()-interval '60 days')  returning id into p3;
  insert into payments (appointment_id,user_id,subtotal,tax_amount,total_amount,status,payment_method,invoice_number,paid_at) values
    (a6,uid_owner,3950.00,276.50,4226.50,'paid','card','INV-2026-0004',now()-interval '180 days') returning id into p4;
  insert into payments (appointment_id,user_id,subtotal,tax_amount,total_amount,status,invoice_number) values
    (a1,uid_owner, 500.00, 35.00, 535.00,'pending','INV-2026-0005') returning id into p5;
  insert into payments (appointment_id,user_id,subtotal,tax_amount,total_amount,status,invoice_number) values
    (a2,uid_owner, 350.00, 24.50, 374.50,'pending','INV-2026-0006') returning id into p6;

  insert into payment_items (payment_id,description,quantity,unit_price) values
    (p1,'General Physical Examination',1,500),
    (p1,'Ear Flush and Cytology',1,400),
    (p1,'CBC Blood Panel',1,800),
    (p1,'Otomax Ear Drops 14 mL',1,280),
    (p1,'Omega-3 Supplement 60 caps',1,350),
    (p2,'DHPP Vaccination',1,350),
    (p2,'Leptospirosis Vaccination',1,250),
    (p2,'Vaccination Consultation',1,200),
    (p3,'General Consultation',1,500),
    (p3,'Intradermal Skin Testing',1,800),
    (p3,'Prednisolone 5mg x10 tabs',1,120),
    (p3,'Revolution Plus topical',1,380),
    (p4,'Dental Scaling and Polishing',1,1200),
    (p4,'General Anaesthesia',1,800),
    (p4,'Full Mouth Radiographs',1,600),
    (p4,'IV Fluid Therapy',1,350),
    (p4,'Meloxicam 1.5mg/mL 10mL',1,250),
    (p4,'Chlorhexidine Oral Rinse',1,280),
    (p4,'Anaesthetic Monitoring Fee',1,470),
    (p5,'General Consultation',1,500),
    (p6,'Vaccination Core FVRCP',1,350);

  -- Reminders
  insert into reminders (user_id,pet_id,type,title,message,due_date) values
    (uid_owner,buddy_id,'vaccine',     'Rabies Vaccine OVERDUE — Buddy',     'Buddy rabies vaccination overdue since January 2026. Required by law.',       current_date),
    (uid_owner,buddy_id,'vaccine',     'Canine Influenza Due Soon — Buddy',  'Buddy Canine Influenza H3N2 vaccine is due in 7 days.',                       current_date+7),
    (uid_owner,luna_id, 'vaccine',     'FVRCP Vaccination OVERDUE — Luna',   'Luna FVRCP vaccine was due Feb 14 2026 and is now overdue.',                  current_date-90),
    (uid_owner,luna_id, 'vaccine',     'FeLV Vaccination OVERDUE — Luna',    'Luna Feline Leukemia vaccine is overdue. Schedule at next visit.',            current_date-90),
    (uid_owner,buddy_id,'appointment', 'Upcoming Appointment — Buddy',       'Buddy has a General Checkup with Dr. Htet Aung Kyaw in 2 days.',             current_date+2),
    (uid_owner,buddy_id,'checkup',     'Dental Recheck Due — Buddy',         'Buddy is due for his 6-month dental recheck. Please book soon.',              current_date+30);

  raise notice E'\n✅ SEED COMPLETE\n   Buddy ID: %  |  Luna ID: %\n   Payments:  INV-2026-0001 → INV-2026-0006\n   4 users, 2 pets, 9 appointments, 4 medical records, 8 vaccinations\n', buddy_id, luna_id;
end $seed$;

-- ================================================================
-- ✅ ALL DONE — verify with:
--   SELECT name, email, role FROM users ORDER BY role;
--   SELECT pet_name, species FROM pets;
--   SELECT count(*) FROM appointments;
--   SELECT count(*) FROM services;
-- ================================================================
--
-- PASSWORDS:
--   admin@mingalarpetclinic.com    → Mingalar@Admin2026
--   htetaung@mingalarpetclinic.com → Mingalar@Vet2026
--   eiphyu@mingalarpetclinic.com   → Mingalar@Rec2026
--   kyawzin@petowner.com           → Mingalar@Owner2026
--
-- NOTE: The 4 UUIDs above match your existing Supabase Auth users.
-- If you have DELETED those auth users and re-created them, their
-- UUIDs will have changed. In that case:
--   1. Run the SQL above (it will still work, just creates orphaned rows)
--   2. Then run this to re-link:
--      UPDATE users SET id = auth.uid()  ← run this in a logged-in session
--   OR find new UUIDs in Auth → Users and update Step 10 manually.
-- ================================================================
