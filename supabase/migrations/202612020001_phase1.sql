create table if not exists public.repositories (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  github_id bigint not null, owner text not null, name text not null, full_name text not null, url text not null,
  is_private boolean not null, default_branch text not null, metadata jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id, github_id)
);
create table if not exists public.repository_analyses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid not null references public.repositories(id) on delete cascade,
  status text not null check (status in ('pending','validating','fetching_metadata','crawling_repository','extracting_files','processing_git_history','completed','failed')),
  progress integer not null default 0 check (progress between 0 and 100), result jsonb, error text,
  created_at timestamptz not null default now(), completed_at timestamptz
);
create table if not exists public.repository_files (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid not null references public.repositories(id) on delete cascade,
  path text not null, extension text, size_bytes bigint not null default 0, content text,
  unique(repository_id, path)
);
create table if not exists public.repository_commits (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid not null references public.repositories(id) on delete cascade,
  sha text not null, message text not null, author_name text, github_login text, committed_at timestamptz,
  unique(repository_id, sha)
);
create table if not exists public.repository_contributors (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid not null references public.repositories(id) on delete cascade,
  github_id bigint not null, login text not null, contributions integer not null, avatar_url text, profile_url text,
  unique(repository_id, github_id)
);
create table if not exists public.github_connections (
  user_id uuid primary key references auth.users(id) on delete cascade, github_user_id bigint not null,
  github_login text not null, encrypted_access_token text not null, permissions jsonb not null default '{}',
  status text not null default 'connected', connected_at timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['repositories','repository_analyses','repository_files','repository_commits','repository_contributors','github_connections'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
drop policy if exists "repository owner access" on public.repositories;
drop policy if exists "analysis owner access" on public.repository_analyses;
drop policy if exists "file owner access" on public.repository_files;
drop policy if exists "commit owner access" on public.repository_commits;
drop policy if exists "contributor owner access" on public.repository_contributors;
drop policy if exists "connection owner access" on public.github_connections;
create policy "repository owner access" on public.repositories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "analysis owner access" on public.repository_analyses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "file owner access" on public.repository_files for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "commit owner access" on public.repository_commits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "contributor owner access" on public.repository_contributors for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "connection owner access" on public.github_connections for select using (auth.uid() = user_id);
create index if not exists analyses_owner_created_idx on public.repository_analyses(user_id, created_at desc);
create index if not exists files_repo_path_idx on public.repository_files(repository_id, path);
create index if not exists commits_repo_date_idx on public.repository_commits(repository_id, committed_at desc);
create index if not exists contributors_repo_count_idx on public.repository_contributors(repository_id, contributions desc);
