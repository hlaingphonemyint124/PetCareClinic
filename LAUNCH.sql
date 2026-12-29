-- Run once: lets admins delete uploaded photos
drop policy if exists "photos_admin_delete" on storage.objects;
create policy "photos_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'blog-covers' and public.get_my_role() = 'admin');
