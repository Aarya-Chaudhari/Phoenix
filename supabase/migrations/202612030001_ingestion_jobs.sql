create table if not exists public.ingestion_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  submitted_url text not null, owner text not null, repo text not null,
  dedupe_key text not null, access_token_hash text,
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  stage text not null default 'pending', progress integer not null default 0 check (progress between 0 and 100),
  details jsonb not null default '{}', repository_id uuid references public.repositories(id) on delete set null,
  analysis_id uuid, attempts integer not null default 0, max_attempts integer not null default 4,
  run_after timestamptz not null default now(), worker_id text, claimed_at timestamptz, heartbeat_at timestamptz,
  error text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), completed_at timestamptz
);
create unique index if not exists ingestion_jobs_active_dedupe_idx
  on public.ingestion_jobs ((coalesce(user_id::text, 'anonymous')), dedupe_key)
  where status in ('pending','processing');
create index if not exists ingestion_jobs_claim_idx on public.ingestion_jobs(status, run_after, created_at);
create index if not exists ingestion_jobs_user_created_idx on public.ingestion_jobs(user_id, created_at desc);
alter table public.repository_analyses add column if not exists job_id uuid unique references public.ingestion_jobs(id) on delete set null;
alter table public.ingestion_jobs enable row level security;
drop policy if exists "ingestion job owner read" on public.ingestion_jobs;
create policy "ingestion job owner read" on public.ingestion_jobs for select using (auth.uid() = user_id);

create or replace function public.claim_ingestion_job(p_worker_id text, p_stale_seconds integer default 300)
returns setof public.ingestion_jobs language plpgsql security definer set search_path = public as $$
declare claimed public.ingestion_jobs;
begin
  update public.ingestion_jobs
    set status = case when attempts >= max_attempts then 'failed' else 'pending' end,
        stage = case when attempts >= max_attempts then 'failed' else 'recovered' end,
        error = case when attempts >= max_attempts then coalesce(error, 'Worker stopped before completing this job.') else error end,
        worker_id = null, claimed_at = null, heartbeat_at = null,
        run_after = now(), updated_at = now()
    where status = 'processing' and heartbeat_at < now() - make_interval(secs => p_stale_seconds);
  update public.repository_analyses a set status='failed', error='Worker stopped and the job exceeded its retry limit.'
    where a.status <> 'completed' and a.job_id in (select id from public.ingestion_jobs where status='failed' and stage='failed');

  select * into claimed from public.ingestion_jobs
   where status = 'pending' and run_after <= now()
   order by created_at
   limit 1 for update skip locked;
  if not found then return; end if;
  update public.ingestion_jobs set status='processing', attempts=attempts+1,
      worker_id=p_worker_id, claimed_at=now(), heartbeat_at=now(), stage='validating',
      progress=1, updated_at=now()
    where id=claimed.id returning * into claimed;
  return next claimed;
end $$;
revoke all on function public.claim_ingestion_job(text, integer) from public, anon, authenticated;
grant execute on function public.claim_ingestion_job(text, integer) to service_role;
