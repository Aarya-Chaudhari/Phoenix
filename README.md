# Phoenix

Phoenix is a software-continuity dashboard for exploring a repository’s metadata, source tree, technologies, commit history, contributors, and onboarding context.

> **Current analysis boundary:** Repository Explorer and its Markdown report use data fetched from the selected GitHub repository. Architecture relationships, maintenance-risk scores, departure impact, knowledge concentration, and repository-grounded Gemini answers are not implemented; those views are clearly marked as awaiting analysis. Phoenix does not fabricate those results.

## Features

- **Accounts:** Supabase email/password sign-up and sign-in, server-validated sessions, protected dashboard routes, and logout.
- **GitHub connection:** Link and disconnect GitHub, display the connected username, and browse repositories the account can access. GitHub credentials stay server-side and are encrypted at rest.
- **Repository input:** Enter a public GitHub URL without connecting GitHub, or select an accessible repository from a connected account. Private repositories require an authorized GitHub connection.
- **Repository crawl:** Fetch repository metadata, languages, relevant file paths and bounded source/config excerpts, recent commits, contributors, and branches. Large results are capped and marked partial when a limit, truncation, or inaccessible file is encountered.
- **Ingestion status:** With the database migrations applied, jobs run through a durable Postgres queue with progress stages, worker recovery, transient retries, deduplication, and manual retry.
- **Repository Explorer:** View selected-repository metadata, file paths, commit activity, contributors, and detected languages.
- **Repository report:** Download a Markdown report based on the selected repository’s fetched data.
- **Future analysis views:** Overview, Archaeologist, Knowledge Graph, Departure Simulator, and Successor Mode identify which results still await implementation. Gemini chat is not yet grounded in repository data.

## Requirements

- Node.js 24 or later. Development is pinned to Node 24.11.1 in `.nvmrc` and `.node-version`.
- npm
- A Supabase project for accounts and durable ingestion
- A GitHub OAuth app configured as a Supabase Auth provider
- A Gemini API key only if using the standalone Successor Mode chat

## Run locally

From the `Phoenix/` application directory:

```powershell
nvm use 24.11.1
npm install
npm run dev
```

The development command starts Next.js and the ingestion worker together. Open the local URL printed by Next.js. If a Phoenix server is already running, stop it with **Ctrl+C** and restart it to load the current scripts and environment.

## Configure Supabase and GitHub

1. Copy `.env.example` to `.env.local` in this application directory.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` from Supabase Project Settings → API.
3. Set `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`. In Supabase Authentication → Providers, enable Email and GitHub. In the GitHub OAuth app, set its callback URL to the Supabase provider callback shown in Supabase’s GitHub provider settings. Add `http://localhost:3000/auth/callback` to Supabase’s allowed redirect URLs. For deployment, configure the deployed callback and set `NEXT_PUBLIC_SITE_URL` to the app’s canonical origin.
4. Set `GITHUB_TOKEN_ENCRYPTION_KEY` to a base64-encoded 32-byte random key. Keep it and the service-role key server-side; never use a `NEXT_PUBLIC_` prefix for secrets.
5. In Supabase SQL Editor, run these migration files in order:
   - `supabase/migrations/202612020001_phase1.sql`
   - `supabase/migrations/202612030001_ingestion_jobs.sql`
6. Restart Phoenix. The worker should connect to the queue and claim pending jobs.

The GitHub OAuth flow uses Supabase’s PKCE callback handling. Phoenix stores the provider credential encrypted using AES-256-GCM, then removes it from the Supabase browser session before redirecting back to the app.

The current GitHub OAuth provider requests `read:user repo` because GitHub OAuth Apps do not offer a read-only private-repository scope. Phoenix only calls read endpoints, but the issued classic OAuth grant is broader than read-only. A deployment requiring least-privilege GitHub permissions should use a GitHub App with read-only Contents and Metadata permissions.

## Prototype fallback and durable ingestion

If the `ingestion_jobs` table is not present, Phoenix falls back to a synchronous crawl so a public repository can still be tried in the local prototype. The fetched data drives the current session’s Repository Explorer, Overview, and Markdown report, but this fallback does not persist the result or provide durable progress. Private-repository fallback requires a valid connected GitHub credential.

Applying both migrations enables the durable path. `npm run dev` starts a worker that claims jobs using `claim_ingestion_job` with row locking, updates persisted progress, retries transient failures with exponential backoff, and recovers stale processing jobs. In production, run `npm run start` for the web app and `npm run worker` as a separately supervised long-running process. Both processes need the Supabase and encryption environment variables.

## Crawl limits

Defaults can be adjusted in `.env.local`:

```env
PHOENIX_MAX_API_PAGES=10
PHOENIX_MAX_FILES=500
PHOENIX_MAX_SOURCE_FILES=100
```

Each API page contains up to 100 records. Relevant file paths are capped at 500 by default; source/config content downloads are capped at 100 files, with a 150 KB per-file limit. Tree truncation, page limits, and inaccessible files are reported as partial results. GitHub rate-limit responses include reset guidance and retry as transient job failures.

## Gemini setup

Set `GEMINI_API_KEY` in `.env.local` for the standalone Successor Mode chat. The key is read only by `src/app/api/gemini/route.ts`. Chat is not yet connected to repository crawl results.

## Commands and verification

```powershell
npm run dev          # Start web app and ingestion worker
npm run worker       # Start only the durable ingestion worker
npm run lint         # Run ESLint
npx tsc --noEmit     # Type-check
npm test             # Run automated unit tests
npm run build        # Build production app
npm run start        # Start production web app
```

Automated tests cover URL validation, token encryption, pagination, rate-limit classification, public/private request behavior with mocked GitHub responses, and large/truncated trees. Live Supabase persistence/RLS and real private-repository permissions require configured external services and must be verified in the target Supabase/GitHub projects.

## Security notes

- Never commit `.env.local`, paste secrets into chat, or expose server-only keys to browser code.
- Supabase RLS scopes stored repositories and jobs to their owner. Anonymous public prototype jobs use an unguessable status token; that token only permits reading/retrying its own job and is not a GitHub credential.
- Disconnecting GitHub revokes the OAuth grant before removing Phoenix’s encrypted credential.
- Revoke and replace any credential that may have been exposed.

## Project layout

```text
src/app/api/             Auth, GitHub, repository, and Gemini routes
src/app/auth/            Sign-in page and OAuth callback
src/lib/github.ts        GitHub API, pagination, and repository crawler
src/lib/crypto.ts        GitHub token encryption
src/workers/ingestion.ts Durable queue worker
supabase/migrations/     Database schema, RLS, and queue claim function
tests/                   Automated tests
```
