# Phoenix

Phoenix is a software-continuity dashboard concept for exploring engineering knowledge, architecture, handover risk, and onboarding. It includes a Gemini-powered chat in Successor Mode.

> **Demo status:** Repository names, contributors, architecture, metrics, and reports are sample data. Phoenix does not currently authenticate with GitHub, inspect a live repository, or persist the settings toggles. The Gemini chat answers based on the conversation; it does not automatically receive the sample dashboard data or read project files.

## Features

- **Overview:** Sample continuity metrics, risk list, architecture preview, decisions, knowledge gaps, and contribution chart.
- **Repository Explorer:** Sample repository structure and activity.
- **Engineering Archaeologist:** Demo investigation timeline and sample evidence.
- **Knowledge Graph:** Search and filter sample architecture nodes, highlight critical paths, and export the visible graph as JSON.
- **Departure Simulator:** Select a sample developer and scope to view illustrative handover risk.
- **Successor Mode:** Chat with Gemini and view a sample onboarding roadmap.
- **Reports:** Print the dashboard or download illustrative Markdown reports.
- **Settings:** Check whether a Gemini API key is configured and adjust demo-only analysis toggles.

## Requirements

- Node.js 20.9 or later
- npm
- A Gemini API key for Successor Mode

## Run locally

From the project root:

```powershell
npm install
npm run dev
```

Open the URL printed by Next.js, usually [http://localhost:3000](http://localhost:3000).

If port 3000 is already serving Phoenix, reuse that page rather than starting another dev server. To restart the existing server, press **Ctrl+C** in the terminal running it, then run `npm run dev` once.

## Configure Gemini

1. Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. In the project root, create or edit `.env.local` and add:

   ```env
   GEMINI_API_KEY=your_api_key
   ```

3. Restart the Next.js dev server so it reloads the environment.
4. Open **Successor Mode** and send a message.

The key is read by the server-side route at `src/app/api/gemini/route.ts`. Keep it server-side: do not rename it to `NEXT_PUBLIC_GEMINI_API_KEY`, put it in client-side code, or commit `.env.local`. This repository's `.gitignore` excludes `.env*` files from Git.

Phoenix currently calls the Gemini `gemini-3.8-flash` model. Chat messages are sent to Google to generate a response. Repository files and the dashboard's sample data are not uploaded automatically.

The Settings page reports whether `GEMINI_API_KEY` is present; that indicator does **not** validate the key or confirm Gemini is available.

### Gemini troubleshooting

- **503 / temporarily unavailable:** Google Gemini was unavailable after Phoenix's retry. Wait briefly and try again. This alone does not mean the key is wrong.
- **Key or permission error:** Check that the key is valid, enabled for the Gemini API, and has no incompatible restrictions.
- **429 / quota:** Check the API project's quota and billing limits in Google AI Studio.
- **Model unavailable:** Check that the selected model is available to the API key and API version.
- **No key configured:** Confirm the variable is exactly `GEMINI_API_KEY` in the root `.env.local`, then restart the dev server.
- **React Flow console warning:** A node/edge configuration warning is separate from the Gemini request and does not cause a Gemini HTTP error.

Never paste an API key into an issue, chat, screenshot, or source file. If a key has been exposed, revoke it and create a replacement.

## Useful commands

```powershell
npm run dev          # Start the development server
npm run lint         # Run ESLint
npx tsc --noEmit     # Type-check without emitting files
npm run build        # Create a production build
npm run start        # Serve the production build
```

For production, set `GEMINI_API_KEY` as a server-side environment variable in the hosting provider, build with `npm run build`, and run `npm run start`. Do not expose the key as a public build variable.

## Project layout

```text
src/
  app/
    api/gemini/route.ts  Gemini server-side API handler
    globals.css          Dashboard styles
    layout.tsx           Root document and metadata
    page.tsx             Dashboard views and interactions
```

## Technology

- Next.js App Router and React
- TypeScript
- Tailwind CSS
- React Flow for architecture diagrams
- Recharts for dashboard charts
- Lucide React for icons
- Google Gemini API for Successor Mode chat
