alter table public.blog_posts add column if not exists cover_images jsonb not null default '[]';
notify pgrst, 'reload schema';
