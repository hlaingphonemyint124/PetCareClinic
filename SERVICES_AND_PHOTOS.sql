-- Run once in Supabase > SQL Editor
alter table public.blog_posts add column if not exists cover_images jsonb not null default '[]';
alter table public.services add column if not exists image_url text;
drop policy if exists "covers_admin_delete" on storage.objects;
drop policy if exists "blog_delete_admin" on public.blog_posts;
create policy "blog_delete_admin" on public.blog_posts for delete using (public.get_my_role() = 'admin');
notify pgrst, 'reload schema';
