
# 🔥 PHOENIX

### Software should outlive its creators.

**PHOENIX is an AI-powered software continuity platform designed to help developers understand, explore, and preserve the knowledge contained within software repositories.**

Software projects are constantly evolving. Developers join, teams change, maintainers leave, and documentation becomes outdated. But the knowledge required to understand and maintain a software project should not disappear when its original developers move on.

Phoenix aims to solve this problem by bringing repository information, technologies, development history, contributors, and onboarding context into one unified workspace.

It connects to GitHub repositories, collects relevant project information, and helps developers explore unfamiliar codebases through a structured repository dashboard.

> **Current implementation status:** Phoenix currently supports GitHub repository exploration, repository crawling, ingestion tracking, and Markdown report generation. Advanced architecture analysis, knowledge graphs, developer departure simulation, maintenance-risk scoring, and repository-grounded Gemini answers are not yet implemented. These views are clearly marked as awaiting analysis. Phoenix does not fabricate results.

---

## 📌 Table of Contents

- [The Problem](#-the-problem)
- [Our Vision](#-our-vision)
- [The Solution](#-the-solution)
- [How Phoenix Works](#-how-phoenix-works)
- [Features](#-features)
- [Current Implementation Status](#-current-implementation-status)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Supabase Configuration](#-supabase-configuration)
- [GitHub OAuth Setup](#-github-oauth-setup)
- [Database Migrations](#-database-migrations)
- [Repository Ingestion](#-repository-ingestion)
- [Gemini Integration](#-gemini-integration)
- [Crawl Limits](#-crawl-limits)
- [Available Commands](#-available-commands)
- [Security](#-security)
- [Project Structure](#-project-structure)
- [Future Roadmap](#-future-roadmap)

---

## 🚨 The Problem

A software repository contains much more than source code.

It contains the history of how a project evolved, the technologies it uses, the decisions made during development, the people who contributed to it, and the knowledge required to maintain it.

However, this information is often scattered across:

- Source code and configuration files.
- GitHub commits and pull requests.
- Documentation and project dependencies.
- Individual developer knowledge.
- Deployment and development workflows.

When an experienced developer leaves a project, the team may lose important context that was never properly documented.

This creates several challenges:

### 1. Knowledge Loss

Important engineering knowledge often remains with the developers who originally built the system.

### 2. Difficult Onboarding

New developers spend considerable time understanding unfamiliar repositories before they can contribute confidently.

### 3. Scattered Engineering Context

Repository structure, development history, technologies, and contributor information are available in different places.

### 4. Maintenance Uncertainty

Teams may struggle to understand which parts of a project have been explored, documented, or adequately maintained.

### 5. Dependency on Individual Developers

Some projects become difficult to maintain when only a small number of contributors understand important parts of the codebase.

**The central problem: Software should not become difficult to maintain simply because the people who created it are no longer available.**

---

## 🎯 Our Vision

Our vision is to make software projects more understandable, maintainable, and transferable.

Phoenix aims to become an AI-powered software continuity engineer that helps preserve the engineering context of a repository.

Instead of treating a repository as a collection of files, Phoenix aims to understand the project as an evolving engineering system.

It focuses on three important goals:

- **Discover:** Understand the repository, its technologies, structure, and development history.
- **Preserve:** Organize important engineering context so that it can be accessed by future contributors.
- **Transfer:** Help new developers understand an existing project and continue its development.

---

## 💡 The Solution

Phoenix provides a centralized software-continuity dashboard for exploring GitHub repositories.

A developer can connect their GitHub account or enter a public repository URL. Phoenix fetches repository metadata, detected programming languages, relevant file paths, source and configuration excerpts, recent commits, contributors, and branches.

The collected information powers the Repository Explorer and downloadable Markdown reports.

Phoenix also includes a durable ingestion system backed by Supabase Postgres, allowing repository analysis jobs to maintain progress, recover from failures, and retry transient errors.

The platform is designed to expand beyond repository exploration into evidence-backed engineering analysis and AI-assisted developer onboarding.

---

## ⚙️ How Phoenix Works

The current workflow:

1. **Authentication:** Users create an account or sign in through Supabase.
2. **GitHub Connection:** Users connect their GitHub account or enter a public repository URL.
3. **Repository Selection:** Users select a repository they want to explore.
4. **Repository Crawling:** Phoenix fetches repository metadata, languages, relevant files, commits, contributors, and branches.
5. **Ingestion Processing:** Repository jobs are processed and their progress is tracked.
6. **Repository Exploration:** Users explore the fetched information through the Phoenix dashboard.
7. **Report Generation:** Users can download a Markdown report containing the fetched repository information.

### Workflow Diagram

```mermaid
flowchart TD
    A[Developer] --> B[Phoenix Dashboard]
    B --> C[Supabase Authentication]
    C --> D[Connect GitHub / Enter Repository URL]
    D --> E[Repository Crawler]
    E --> F[GitHub API]
    F --> G[Repository Metadata]
    F --> H[Source Files and Configuration]
    F --> I[Commits, Contributors and Branches]
    G --> J[Repository Ingestion]
    H --> J
    I --> J
    J --> K[Supabase Postgres Queue]
    K --> L[Repository Explorer]
    L --> M[Markdown Report]
```

---

## ✨ Features

### 1. 🔐 Authentication and User Accounts

Phoenix uses Supabase Authentication to provide:

- Email and password registration.
- User sign-in and sign-out.
- Server-validated sessions.
- Protected dashboard routes.
- User-specific data access.

### 2. 🐙 GitHub Integration

Phoenix allows users to connect their GitHub accounts.

Users can:

- Connect and disconnect GitHub.
- View their connected GitHub username.
- Browse repositories accessible through their account.
- Select repositories for exploration.
- Access private repositories through an authorized GitHub connection.

GitHub credentials remain server-side and are encrypted at rest.

### 3. 🔗 Public Repository Input

Users do not necessarily need to connect GitHub.

They can directly enter a public GitHub repository URL to start exploring it.

Private repositories require an authorized GitHub connection.

### 4. 🔍 Repository Crawler

Phoenix fetches important information from the selected repository.

This includes:

- Repository metadata.
- Programming languages.
- Relevant file paths.
- Bounded source-code excerpts.
- Configuration-file excerpts.
- Recent commit history.
- Contributors.
- Repository branches.

The crawler uses configurable limits to prevent excessively large repository downloads.

Incomplete results are marked as partial when limits, inaccessible files, or GitHub tree truncation prevent a complete crawl.

### 5. 📊 Repository Explorer

The Repository Explorer provides a centralized view of the selected repository.

Users can explore:

- Repository information.
- File and directory paths.
- Detected technologies and languages.
- Recent commit activity.
- Contributors.
- Branch information.

This helps developers get an initial understanding of an unfamiliar codebase without manually navigating multiple GitHub sections.

### 6. ⏳ Durable Repository Ingestion

Phoenix supports a persistent ingestion queue using Supabase Postgres.

When the required database migrations are applied, the system supports:

- Persistent ingestion jobs.
- Progress tracking.
- Database-backed job processing.
- Job deduplication.
- Transient failure retries.
- Exponential backoff.
- Recovery of stale processing jobs.
- Manual retry.

### 7. 📄 Markdown Repository Reports

Phoenix allows users to download a Markdown report generated from the selected repository's fetched data.

The report provides a portable summary of the available repository information.

It reflects the actual fetched data and does not claim to include analysis that has not been implemented.

### 8. 🚧 Future Software Continuity Capabilities

Phoenix is designed to expand into several deeper analysis modules.

These are planned capabilities and are not yet implemented:

**Engineering Archaeologist**

Reconstruct architectural context and engineering decisions using repository evidence such as files, commits, documentation, and configuration.

**Knowledge Graph**

Build an interactive graph connecting contributors, files, modules, dependencies, and engineering decisions.

**Developer Departure Simulator**

Explore the potential impact of losing an important contributor and identify areas that may require better documentation or knowledge transfer.

**Successor Mode**

Provide a repository-grounded AI assistant that helps new developers understand unfamiliar codebases.

**Continuity Analysis**

Identify knowledge gaps and assess project-maintenance risks using explainable repository evidence.

---

## 📍 Current Implementation Status

Phoenix deliberately distinguishes implemented functionality from planned capabilities.

| Feature | Status |
|---|---|
| Supabase authentication | Implemented |
| Protected dashboard routes | Implemented |
| GitHub account connection | Implemented |
| GitHub repository browsing | Implemented |
| Public repository URL input | Implemented |
| Private repository access | Implemented with authorized GitHub connection |
| Repository metadata fetching | Implemented |
| Programming language detection | Implemented |
| Relevant file-path fetching | Implemented |
| Bounded source/configuration excerpts | Implemented |
| Recent commit fetching | Implemented |
| Contributor fetching | Implemented |
| Branch fetching | Implemented |
| Repository Explorer | Implemented |
| Markdown report generation | Implemented |
| Durable ingestion queue | Available after migrations |
| Engineering Archaeologist analysis | Planned |
| Interactive Knowledge Graph | Planned |
| Developer Departure Simulator | Planned |
| Maintenance-risk scoring | Planned |
| Knowledge concentration analysis | Planned |
| Repository-grounded Gemini assistant | Planned |

**Important:** The standalone Gemini chat is not currently connected to repository crawl results. Its responses should not be treated as repository-grounded analysis.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend application and API routes |
| React | User interface |
| TypeScript | Type-safe application development |
| Node.js | Application runtime and ingestion worker |
| Supabase | Authentication and database |
| PostgreSQL | Persistent storage and ingestion queue |
| GitHub REST API | Repository information and source retrieval |
| Google Gemini API | Standalone Successor Mode chat |
| AES-256-GCM | GitHub credential encryption |
| npm | Package management |

---

## 🏗️ System Architecture

```text
                         DEVELOPER
                             |
                             v
                    PHOENIX DASHBOARD
                         Next.js
                             |
              +--------------+--------------+
              |                             |
              v                             v
       SUPABASE AUTH                  PHOENIX API
       Authentication                      |
              |                            |
              v                            v
       User Sessions                  GITHUB API
                                           |
                                           v
                                  REPOSITORY CRAWLER
                                           |
                 +-------------------------+----------------------+
                 |                         |                      |
                 v                         v                      v
           Repository                 Source Files            GitHub
           Metadata                   and Config              Activity
                 |                         |                      |
                 +-------------------------+----------------------+
                                           |
                                           v
                                    INGESTION JOB
                                           |
                                           v
                                    SUPABASE POSTGRES
                                           |
                                           v
                                    INGESTION WORKER
                                           |
                                           v
                                   REPOSITORY RESULTS
                                           |
                             +-------------+-------------+
                             |                           |
                             v                           v
                      REPOSITORY EXPLORER          MARKDOWN REPORT
```

---

## 🚀 Getting Started

### Prerequisites

Make sure you have:

- Node.js 24 or later.
- npm.
- A Supabase project.
- A GitHub OAuth application configured as a Supabase Auth provider.
- A Gemini API key only if using the standalone Successor Mode chat.

Development is pinned to Node.js `24.11.1` using `.nvmrc` and `.node-version`.

### 1. Clone the Repository

```bash
git clone https://github.com/Aarya-Chaudhari/Phoenix.git
```

Navigate to the application directory:

```bash
cd Phoenix
```

### 2. Select Node.js Version

```powershell
nvm use 24.11.1
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Copy `.env.example` to `.env.local` in the application directory.

```powershell
Copy-Item .env.example .env.local
```

Add your Supabase, GitHub, encryption, and optional Gemini credentials.

### 5. Configure Supabase

Follow the [Supabase Configuration](#-supabase-configuration) section.

### 6. Start the Application

```bash
npm run dev
```

The development command starts Next.js and the ingestion worker together.

Open the local URL printed by Next.js.

> **Tip:** If Phoenix is already running, stop the existing process using `Ctrl + C` and restart it to load the current scripts and environment variables.

---

## 🔑 Environment Variables

Configure the following variables in `.env.local`.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=

GITHUB_OAUTH_CLIENT_ID=
GITHUB_OAUTH_CLIENT_SECRET=
GITHUB_TOKEN_ENCRYPTION_KEY=

NEXT_PUBLIC_SITE_URL=http://localhost:3000

GEMINI_API_KEY=

PHOENIX_MAX_API_PAGES=10
PHOENIX_MAX_FILES=500
PHOENIX_MAX_SOURCE_FILES=100
```

### Environment Variable Explanation

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase service-role key |
| `GITHUB_OAUTH_CLIENT_ID` | GitHub OAuth application client ID |
| `GITHUB_OAUTH_CLIENT_SECRET` | GitHub OAuth application client secret |
| `GITHUB_TOKEN_ENCRYPTION_KEY` | Base64-encoded 32-byte encryption key |
| `NEXT_PUBLIC_SITE_URL` | Canonical application URL |
| `GEMINI_API_KEY` | Gemini API key for standalone chat |
| `PHOENIX_MAX_API_PAGES` | Maximum GitHub API pages |
| `PHOENIX_MAX_FILES` | Maximum relevant file paths |
| `PHOENIX_MAX_SOURCE_FILES` | Maximum source/configuration files downloaded |

### Generate Encryption Key

Generate a secure base64-encoded 32-byte encryption key using Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Store this key securely. Phoenix requires the same key to decrypt previously encrypted GitHub credentials.

> Never expose server-only secrets through variables prefixed with `NEXT_PUBLIC_`.

---

## 🗄️ Supabase Configuration

Phoenix uses Supabase for authentication and durable repository ingestion.

### Setup

1. Create a Supabase project.
2. Open **Project Settings → API**.
3. Copy the project URL.
4. Copy the anon/publishable key.
5. Copy the service-role key.
6. Add the values to `.env.local`.

### Authentication Setup

1. Open **Authentication → Providers**.
2. Enable Email authentication.
3. Enable GitHub authentication.
4. Configure the GitHub OAuth application.
5. Add the appropriate callback and redirect URLs.

### Row Level Security

Phoenix uses Supabase Row Level Security to scope stored repositories and ingestion jobs to their owners.

Apply the provided SQL migrations before using the durable ingestion system.

---

## 🐙 GitHub OAuth Setup

Phoenix uses GitHub OAuth through Supabase Authentication.

### Steps

1. Open GitHub Developer Settings.
2. Create a new OAuth application.
3. Configure its application URL.
4. Set the authorization callback URL to the Supabase provider callback URL shown in Supabase's GitHub provider settings.
5. Copy the GitHub OAuth Client ID.
6. Generate and copy the Client Secret.
7. Add both values to `.env.local`.
8. Enable GitHub in Supabase Authentication Providers.

Add the local callback URL to Supabase's allowed redirect URLs:

```text
http://localhost:3000/auth/callback
```

For deployment, configure the deployed callback URL and update:

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

### GitHub Security Note

The current GitHub OAuth provider requests:

```text
read:user repo
```

GitHub OAuth Apps do not provide a read-only scope for private repositories.

Phoenix currently uses read endpoints, but the classic OAuth grant is broader than read-only.

For a least-privilege deployment, consider using a GitHub App configured with read-only Contents and Metadata permissions.

---

## 🗃️ Database Migrations

Open the Supabase SQL Editor and execute the following migration files in order:

**Migration 1**

```text
supabase/migrations/202612020001_phase1.sql
```

**Migration 2**

```text
supabase/migrations/202612030001_ingestion_jobs.sql
```

These migrations configure the application database, policies, durable ingestion jobs, and queue-claim functionality.

After applying both migrations, restart Phoenix.

The ingestion worker should connect to the queue and begin claiming pending jobs.

---

## ⏳ Repository Ingestion

Phoenix supports two ingestion modes.

### 1. Durable Ingestion

When both database migrations are applied, Phoenix uses a persistent Postgres-backed job queue.

The ingestion worker:

- Claims pending jobs through `claim_ingestion_job`.
- Uses row locking to coordinate job claiming.
- Updates persisted progress.
- Retries transient failures.
- Uses exponential backoff.
- Deduplicates jobs.
- Recovers stale processing jobs.
- Supports manual retry.

In development, the following command starts the application and worker together:

```bash
npm run dev
```

### Production Worker

In production, run the web application and worker as separate supervised processes.

Start the web application:

```bash
npm run start
```

Start the ingestion worker separately:

```bash
npm run worker
```

Both processes require the Supabase and encryption environment variables.

> **Deployment consideration:** The ingestion worker is a long-running process. A request-triggered serverless function cannot simply replace a continuously running worker. Use a hosting environment that supports a separately supervised worker process.

### 2. Prototype Fallback

If the `ingestion_jobs` table is not present, Phoenix falls back to synchronous crawling.

This allows a public repository to be explored in the local prototype.

In fallback mode:

- Repository data drives the current session's Repository Explorer, Overview, and Markdown report.
- Results are not persisted as durable ingestion jobs.
- Durable progress tracking is unavailable.
- Private repository access still requires a valid connected GitHub credential.

---

## 🤖 Gemini Integration

Phoenix supports a standalone Gemini-powered chat in Successor Mode.

To configure it, add the following variable:

```env
GEMINI_API_KEY=your_gemini_api_key
```

The key is accessed only by:

```text
src/app/api/gemini/route.ts
```

**Current limitation:** Gemini chat is not yet connected to the repository crawler or its fetched results. Therefore, it should not be considered a repository-grounded engineering assistant at this stage.

Future development aims to connect Gemini to repository context and provide evidence-backed answers with references to relevant files and commits.

---

## 📏 Crawl Limits

Phoenix uses configurable limits to prevent excessively large repository crawls.

Default configuration:

```env
PHOENIX_MAX_API_PAGES=10
PHOENIX_MAX_FILES=500
PHOENIX_MAX_SOURCE_FILES=100
```

| Limit | Default |
|---|---:|
| GitHub API pages | 10 |
| Records per API page | Up to 100 |
| Relevant file paths | 500 |
| Source/configuration files | 100 |
| Maximum downloaded file size | 150 KB |

Large repositories may produce partial results.

Phoenix reports partial results when:

- A configured page limit is reached.
- The GitHub repository tree is truncated.
- A relevant file cannot be accessed.
- A configured file limit is reached.

GitHub rate-limit responses include reset guidance and are retried as transient job failures.

---

## 🧪 Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js and the ingestion worker |
| `npm run worker` | Start only the durable ingestion worker |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run TypeScript type checking |
| `npm test` | Run automated unit tests |
| `npm run build` | Build the production application |
| `npm run start` | Start the production web application |

### Automated Testing

The current automated tests cover:

- Repository URL validation.
- GitHub token encryption.
- GitHub API pagination.
- Rate-limit classification.
- Public/private request behavior using mocked GitHub responses.
- Large and truncated repository trees.

Live Supabase persistence, Row Level Security, and real private-repository permissions should be verified using the configured external services.

---

## 🔒 Security

Security is an important part of Phoenix because it handles repository access and authentication credentials.

The application follows these practices:

- GitHub credentials remain server-side.
- GitHub credentials are encrypted at rest using AES-256-GCM.
- Supabase sessions are validated on the server.
- Supabase Row Level Security scopes stored repositories and jobs to their owners.
- Service-role keys are never exposed to browser code.
- Environment secrets are stored outside source control.
- Anonymous public prototype jobs use unguessable status tokens.

### Important Security Guidelines

- Never commit `.env.local`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY`.
- Never expose `GITHUB_OAUTH_CLIENT_SECRET`.
- Never expose `GITHUB_TOKEN_ENCRYPTION_KEY`.
- Never expose `GEMINI_API_KEY` to browser code.
- Never share credentials in public issues or chat.
- Revoke and replace credentials if they may have been exposed.

When a user disconnects GitHub, Phoenix revokes the OAuth grant before removing its encrypted credential.

---

## 📁 Project Structure

```text
Phoenix/
│
├── src/
│   │
│   ├── app/
│   │   ├── api/
│   │   │   └── Auth, GitHub, repository and Gemini API routes
│   │   │
│   │   └── auth/
│   │       └── Sign-in page and OAuth callback
│   │
│   ├── lib/
│   │   ├── github.ts
│   │   │   └── GitHub API, pagination and repository crawler
│   │   │
│   │   └── crypto.ts
│   │       └── GitHub token encryption
│   │
│   └── workers/
│       └── ingestion.ts
│           └── Durable repository ingestion worker
│
├── supabase/
│   └── migrations/
│       └── Database schema, RLS and queue claim function
│
├── tests/
│   └── Automated unit tests
│
├── .env.example
├── .nvmrc
├── .node-version
├── package.json
└── README.md
```

---

## 🚀 Future Roadmap

Phoenix is being developed toward a more complete software-continuity platform.

The following capabilities represent planned future work.

### Engineering Archaeologist

- [ ] Analyze repository architecture using actual source files.
- [ ] Reconstruct engineering decisions from commits and documentation.
- [ ] Identify important modules and dependencies.
- [ ] Attach evidence and confidence to reconstructed information.

### Interactive Knowledge Graph

- [ ] Map developers and their repository contributions.
- [ ] Connect files, modules, dependencies, and decisions.
- [ ] Visualize relationships between repository components.
- [ ] Allow users to inspect the evidence behind graph relationships.

### Developer Departure Simulator

- [ ] Analyze observable contributor activity.
- [ ] Identify areas with concentrated contributions.
- [ ] Detect poorly documented or difficult-to-understand modules.
- [ ] Estimate potential continuity risks using explainable evidence.

### Successor Mode

- [ ] Connect Gemini to repository crawl results.
- [ ] Provide answers grounded in actual repository files.
- [ ] Reference relevant files and commits.
- [ ] Generate repository-specific onboarding guidance.
- [ ] Help developers navigate unfamiliar codebases.

### Continuity Assessment

- [ ] Develop an evidence-backed continuity assessment.
- [ ] Identify documentation and knowledge gaps.
- [ ] Evaluate deployment and testing information.
- [ ] Support practical successor-readiness tasks.

---

## 🌟 Why Phoenix?

A repository should not become a mystery when its original developers leave.

Phoenix aims to make software knowledge easier to discover, preserve, and transfer.

It starts by organizing the information already available in a repository and builds toward a future where developers can understand unfamiliar projects with less friction.

**Developers leave. Projects evolve. Knowledge should survive.**

# PHOENIX 🔥

*Software should outlive its creators.*
