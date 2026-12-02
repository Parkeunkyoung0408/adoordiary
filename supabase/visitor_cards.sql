-- ============================================================
-- Supabase: visitor_cards (방명록) 테이블 + 전송 횟수 제한 컬럼
-- ============================================================
-- Supabase Dashboard → SQL Editor → New query → 전체 실행
-- 이미 테이블이 있는 경우에도 안전하게 다시 실행할 수 있습니다.
--   - 테이블이 없을 때만 새로 만들고 RLS를 켭니다.
--   - 기존 테이블에는 횟수 제한용 컬럼/인덱스만 추가합니다.
-- 서버(API)는 SUPABASE_SERVICE_ROLE_KEY 로 접근하므로 RLS의 영향을 받지 않습니다.
-- ============================================================

do $$
begin
  if not exists (
    select 1 from pg_tables where schemaname = 'public' and tablename = 'visitor_cards'
  ) then
    create table public.visitor_cards (
      id uuid primary key default gen_random_uuid(),
      user_text text not null,
      artwork_id integer not null check (artwork_id between 1 and 20),
      storage_path text,
      storage_url text not null,
      created_at timestamptz not null default now()
    );

    alter table public.visitor_cards enable row level security;

    create policy "Allow public read visitor cards"
      on public.visitor_cards
      for select
      to anon, authenticated
      using (true);
  end if;
end
$$;

-- 전송 횟수 제한용: 기기 ID(쿠키)와 IP 해시. 원본 IP는 저장하지 않습니다.
alter table public.visitor_cards add column if not exists device_id text;
alter table public.visitor_cards add column if not exists ip_hash text;

create index if not exists visitor_cards_created_at_idx
  on public.visitor_cards (created_at desc);
create index if not exists visitor_cards_device_created_idx
  on public.visitor_cards (device_id, created_at desc);
create index if not exists visitor_cards_ip_created_idx
  on public.visitor_cards (ip_hash, created_at desc);
