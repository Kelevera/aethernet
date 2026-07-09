# AetherNet

A futuristic AI agent marketplace and orchestration hub — built as a single-file React application. Discover, license, and create AI agents; chat with them live in a sandbox; get AI-powered recommendations; consult a Strategic Advisor; track your activity in an analytics dashboard.

**[Live demo](https://aethernet-jnzay5o12-keleveras-projects.vercel.app)**

## Features

- **Discover** — search, filter, and sort a curated catalog of AI agents, plus goal-based AI recommendations
- **Agent Sandbox** — live chat with any agent, powered by its own persona
- **Create Agent wizard** — build a custom agent manually or with AI-assisted drafting
- **My Collection** — license agents or manage the ones you've created
- **Strategic Advisor** — a dedicated chat for high-level guidance on building with agents
- **Analytics dashboard** — usage trends and activity charts (Recharts)
- **Export** — copy or download any agent's definition as JSON

## Tech stack

React 19 · Vite · Tailwind CSS v4 · [lucide-react](https://lucide.dev/) · [Recharts](https://recharts.org/) — no backend, no database. State is a single `useReducer` + Context, persisted to `localStorage`.

## Running locally

```bash
npm install
npm run dev
```

## A note on the AI features

Every AI-powered feature (the Sandbox, Recommendations, Create-with-AI, and the Advisor) calls `window.claude.complete()` — an API that only exists when this app runs inside a **Claude.ai Artifact**. Outside that environment (including this local dev server and any plain static deployment), those features detect the missing API and show a friendly "AI assist is currently unavailable" message rather than erroring — every other feature (Discover, filters, Sandbox UI, Create wizard manual entry, My Collection, Analytics, persistence) works normally everywhere.

## Build

```bash
npm run build
```

Outputs a static site to `dist/` — deployable to any static host (Vercel, Netlify, GitHub Pages, Cloudflare Pages, etc.).
