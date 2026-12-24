# Imran Shahadat — Portfolio

Personal portfolio of **Imran Shahadat**, a Python & LLM Engineer based in
Lahore, Pakistan (available for immediate on-site joining).

A production-ready Next.js application: server-side rendered, content
backed by **Neon Postgres** (with a zero-config JSON fallback), editable
through a password-protected admin editor **and** an integrated
**MCP server** so your AI assistant can update it.

- Email: imranali.13imran@gmail.com
- Phone: +92 305 6151224
- LinkedIn: [linkedin.com/in/imranshahadat](https://www.linkedin.com/in/imranshahadat/)
- GitHub: [github.com/imranshahadat](https://github.com/imranshahadat)

---

## Architecture

```
                         ┌──────────────────────────┐
   Visitors ────────────►│  Next.js (SSR, dynamic)  │
   /admin editor ───────►│  /api/content  (auth)    │
   AI assistant ────────►│  /api/mcp       (token)  │──┐ remote MCP
                         └────────────┬─────────────┘  │
                                      │                │
                          ┌───────────▼───────────┐    │
                          │  src/lib/storage.ts   │    │
                          │  validate + cache     │    │
                          └───────┬───────┬───────┘    │
                    DATABASE_URL  │       │  no DB     │
                    (Neon/any     ▼       ▼            │
                     Postgres)  content table   portfolio.json
                                + revisions     (+ .backup)
                                      ▲            ▲
        Local MCP (stdio) ────────────┴────────────┘
        mcp/dist/mcp/server.js  (same tools, run by Claude
                                 Desktop / Cursor / Claude Code)
```

- **Rendering** — every page is server-side rendered per request
  (`force-dynamic`) with a ~2 s content cache: content changes are live
  within seconds, with no rebuild or restart.
- **Storage** — one validated JSONB document in Postgres (Neon recommended)
  with automatic revision snapshots; falls back to `src/data/portfolio.json`
  when `DATABASE_URL` is not set.
- **Editing** — admin editor (browser), MCP tools (your AI), or the JSON
  file (direct edit). All three go through the same validation.
- **Project detail pages** — every featured project gets `/projects/<slug>`
  with Overview, Requirements, Docs & Diagrams (uploaded PDFs rendered
  inline) and a live **Code structure** tree from the GitHub API.
- **MCP** — one tool implementation, two transports: local stdio
  (`mcp/server.ts`) and remote HTTP (`/api/mcp`, bearer-token). Eight
  token-efficient tools (orient → read slices → targeted updates). Full
  guide: **[docs/HOW-TO-USE-THE-MCP-SERVER.md](docs/HOW-TO-USE-THE-MCP-SERVER.md)**.

## Stack

Next.js 13 (App Router, SSR) · TypeScript · PostgreSQL (`pg`, Neon-ready) ·
Tailwind CSS · zod (content schema) · MCP TypeScript SDK ·
react-hook-form · react-hot-toast · lucide-react.

---

## Quick start

```bash
npm install

# minimum config (runs in file mode, no database needed):
cp .env.example .env.local   # set ADMIN_PASSWORD

npm run dev                  # site: http://localhost:3000
                             # editor: http://localhost:3000/admin
```

Production:

```bash
npm run build
npm start
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_PASSWORD` | yes | Password for the `/admin` editor |
| `DATABASE_URL` | recommended | Neon/Postgres pooled connection string. Without it the app runs in file mode |
| `MCP_TOKEN` | for remote MCP | Bearer token protecting `POST /api/mcp` |

Copy `.env.example` → `.env.local` locally; set them in your host's
dashboard when deploying. Never commit `.env.local`.

## Database setup (Neon, ~5 minutes)

1. Create a free project at <https://neon.tech> and copy the **POOLED**
   connection string (host contains `-pooler`), e.g.
   `postgresql://user:pass@ep-…-pooler.region.aws.neon.tech/neondb?sslmode=require`.
2. Put it in `.env.local` as `DATABASE_URL`.
3. `npm run db:setup` — creates the tables and seeds them from
   `src/data/portfolio.json` (only when empty; safe to re-run):

   - `content` — single row, the whole content document as JSONB
   - `content_revisions` — snapshot of the replaced version on **every**
     save (last 50 kept) → every admin/MCP save is undoable

That's it. The app, the admin editor and both MCP transports now share this
database. Works unchanged with any other Postgres (Supabase, RDS, local).

---

## Updating content

Everything visible on the site — texts, links, image paths, lists, SEO
title — lives in one validated document. Three ways to change it:

### 1. Admin editor — [localhost:3000/admin](http://localhost:3000/admin)

Log in with `ADMIN_PASSWORD`. Tabs cover Profile & Site, Hero & Stats,
Experience, Projects, Tech stack, Skill cards, Education & Sidebar. The
Projects tab also edits the **detail-page extras**: overview, functional &
non-functional requirements, documents & diagrams (with file upload), slug
and code repo. Saving validates, snapshots a revision (DB mode) and the
live site updates within ~2 s. Uploads go to `public/uploads/`.

### 2. Your AI assistant (MCP) — recommended for everyday edits

Connect Claude Desktop / Cursor / Claude Code and just ask: “add a project…”,
“replace the Kafka card with Ktor…”, “roll back the last change”, “upload the
HLD PDF and attach it to the RAG project”. The tools are token-efficient:
`list_sections` orients (~200 tokens), `get_portfolio` reads a `path` slice
(~4–110 tokens), `update_portfolio` patches one dot-path. Step-by-step setup,
tool reference and troubleshooting:
**[docs/HOW-TO-USE-THE-MCP-SERVER.md](docs/HOW-TO-USE-THE-MCP-SERVER.md)**.

Eight tools: `list_sections`, `get_portfolio`, `search_portfolio`,
`update_portfolio`, `upload_media`, `list_media`, `list_revisions`,
`restore_revision`.

### 3. Edit the JSON directly

`src/data/portfolio.json` holds every section, grouped and commented by
structure in [src/lib/schema.ts](src/lib/schema.ts) (the zod schema is the
source of truth for what's allowed). A running server serves edits within
~2 s; in file mode a one-step backup is written to
`src/data/portfolio.backup.json` on each save.

### Project detail pages

Clicking a featured project opens `/projects/<slug>` — Overview,
Requirements (functional / non-functional), Docs & Diagrams (uploaded PDFs
rendered inline, images full-width) and **Code structure**: the repo's file
tree fetched live from the GitHub API and cached for an hour (public repos
only). Everything on the detail page comes from optional fields on the
project (`overview`, `requirements`, `documents`, `slug`, `codeRepo`) — a
plain card without them still works, and the URL derives from the title
when `slug` is absent.

### Publishing

- **Database mode:** content lives in Neon — already live on your
  deployment. Push code changes and any committed images
  (`public/images/`, `public/uploads/`) with git as usual.
- **File mode:** commit & push `src/data/portfolio.json` after editing —
  your host rebuilds with the new content.

---

## Deployment

### Vercel (or any Node host with serverless semantics)

1. Import the repo; add env vars `DATABASE_URL`, `ADMIN_PASSWORD`,
   `MCP_TOKEN`; run `npm run db:setup` locally against the same
   `DATABASE_URL` once (seeding).
2. Deploy — pages render server-side from Postgres; admin edits and remote
   MCP go live without a rebuild.
3. **Files caveat:** serverless filesystems are read-only and ephemeral.
   The database content works everywhere, but uploaded files need to be
   committed to the repo (then referenced as `/images/…`) or served from
   object storage.

### VPS / Docker / Render / Railway (persistent disk, `npm start`)

```bash
npm ci && npm run build && npm start   # Node 18+
```

Everything works as-is: database content **and** `upload_media`/admin
uploads write to the local `public/uploads/` disk.

## Security

- `/admin` and `PUT /api/content` require the `ADMIN_PASSWORD` session.
- `/api/mcp` requires `Authorization: Bearer <MCP_TOKEN>`; it refuses all
  traffic when `MCP_TOKEN` is unset.
- Every save is schema-validated; keys that aren't in the schema are
  **rejected**, never silently dropped.
- Keep `.env.local` out of git (already ignored); rotate `MCP_TOKEN` if it
  leaks. Serve over HTTPS (default on all major hosts).

## Project structure

```
src/
  app/                    pages & API routes
    page.tsx              SSR homepage (async server components)
    admin/page.tsx        /admin content editor (client)
    api/auth/             admin login
    api/content/          GET/PUT content (admin)
    api/mcp/              remote MCP endpoint (bearer token)
    api/upload/           media/document upload (admin)
    api/github-tree/      repo file tree for project detail pages
    projects/[slug]/      SSR project detail pages
  components/projects/    detail-page tabs + code-structure tree
  lib/
    schema.ts             zod content schema + unknown-key guard
    storage.ts            Postgres/JSON storage, cache, revisions
    portfolio-tools.ts    the eight MCP tools (shared core)
    content.ts            public content API used by pages
    slug.ts               slugify + GitHub repo parsing
    auth.ts               admin session tokens
  data/portfolio.json     seed + fallback content document
mcp/server.ts             local stdio MCP server (→ mcp/dist/)
scripts/db-setup.mjs      create tables + seed  (npm run db:setup)
docs/HOW-TO-USE-THE-MCP-SERVER.md
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` / `npm start` | Production build & serve (SSR) |
| `npm run db:setup` | Create tables + seed from the JSON file |
| `npm run mcp:build` | Compile the stdio MCP server |
| `npm run mcp` | Compile & run the stdio MCP server locally |
| `npm run lint` | ESLint |

## Troubleshooting

- **`bus error` during `npm run build` on macOS** — known Next 13.5 + swc
  issue on some Apple Silicon setups: `rm -rf .next` and retry; if it
  persists, run the build under Node 18.
- **`next: command not found`** — run `npm install` first (the `.bin` path
  is created by the install).
- **`relation "content" does not exist` / table empty** — run
  `npm run db:setup` with the same `DATABASE_URL` as the app.
- **MCP client issues** — see the troubleshooting table in
  [docs/HOW-TO-USE-THE-MCP-SERVER.md](docs/HOW-TO-USE-THE-MCP-SERVER.md).
