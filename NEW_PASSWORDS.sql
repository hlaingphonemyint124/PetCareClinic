-- Replace each CHANGE_ME with your own long password, run once in Supabase SQL Editor,
-- then delete the query. Do not save this file with real passwords in it.
do $$
declare account record;
begin
  for account in select * from (values
    ('admin@mingalarpetclinic.com', 'CHANGE_ME'), ('htetaung@mingalarpetclinic.com', 'CHANGE_ME'),
    ('eiphyu@mingalarpetclinic.com', 'CHANGE_ME'), ('kyawzin@petowner.com', 'CHANGE_ME')) as t(email, pass)
  loop
    if account.pass = 'CHANGE_ME' or length(account.pass) < 12 then
      raise exception 'Set a password of 12 or more characters for %', account.email;
    end if;
    update auth.users set encrypted_password = extensions.crypt(account.pass, extensions.gen_salt('bf')) where email = account.email;
  end loop;
end $$;
