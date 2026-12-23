-- =====================================================================
-- HánFlash · Cấu trúc bảng & bảo mật RLS cho đồng bộ tiến độ trên Supabase
-- Cách cài đặt (1 phút):
--   1. Mở Supabase Dashboard → SQL Editor → dán toàn bộ file này và bấm Run.
--   2. Vào Authentication → Providers → Email:
--      Bật Email provider và TẮT "Confirm email" (vì HánFlash dùng tài khoản
--      nhanh không cần email thật dạng <ten_dang_nhap>@hanflash.app).
--   3. Vào Project Settings → API → chép Project URL và anon/public key
--      dán vào zh/js/ai-tutor-config.js (mục supabase.url và supabase.anonKey)
--      hoặc dán trực tiếp trong mục Cài đặt → Tài khoản & đồng bộ trên web.
-- =====================================================================

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text,
  v integer not null default 1,
  score integer not null default 0,
  updated_at bigint not null default 0,
  progress jsonb not null default '{}'::jsonb,
  synced_at timestamptz not null default now()
);

create index if not exists ix_user_progress_updated_at on public.user_progress(updated_at desc);

alter table public.user_progress enable row level security;

drop policy if exists "Users read own progress" on public.user_progress;
create policy "Users read own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own progress" on public.user_progress;
create policy "Users insert own progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own progress" on public.user_progress;
create policy "Users update own progress"
  on public.user_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own progress" on public.user_progress;
create policy "Users delete own progress"
  on public.user_progress for delete
  using (auth.uid() = user_id);
