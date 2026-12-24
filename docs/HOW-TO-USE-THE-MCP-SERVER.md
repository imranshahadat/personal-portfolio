# How to use the Portfolio MCP server

This project ships its own **MCP (Model Context Protocol) server**. MCP is
the open standard that lets AI assistants (Claude Desktop, Cursor, Claude
Code, Windsurf, Gemini CLI…) call tools. Connect it once and from then on
you update your portfolio by **talking**:

> “Add a project ‘Kubernetes RAG Operator’ — FastAPI, LangGraph, K8s — with
> the repo link github.com/imran/rag-operator.”

> “Copy the CV from ~/Documents/CV-2026.pdf into the portfolio and point the
> Download CV button at it.”

> “What changed recently? Roll back the last update.”

The same six tools are exposed **two ways** — pick whichever fits your
workflow (you can use both at once):

| | Local (stdio) | Remote (HTTP) |
| --- | --- | --- |
| Where the AI runs | On your laptop | Anywhere, against your deployed site |
| Config | One JSON block in the MCP client | Site URL + bearer token |
| Updates go to | The database you configured (or local JSON file) | The live database behind your deployed site |
| Best for | Editing comfortably while developing | Updating the live portfolio without touching git |

---

## 0. Prerequisites

- Node.js 18+ and this repo cloned
- `npm install` once
- If you use the local stdio server: `npm run mcp:build` (the compiled
  server is committed at `mcp/dist/mcp/server.js`, so this is only needed
  after you change `mcp/server.ts` or the schema)

---

## 1. Decide where content lives (5 minutes, recommended)

The app supports two storage modes, chosen by the `DATABASE_URL`
environment variable:

- **Database mode (recommended)** — content lives in a `content` table in
  Postgres. Works with [Neon](https://neon.tech) (free tier is plenty),
  Supabase, RDS or any Postgres. Admin-editor saves, MCP saves and direct
  SQL all go to the same place, and the deployed site picks changes up
  without a rebuild.
- **File mode (fallback)** — no `DATABASE_URL`: content is
  `src/data/portfolio.json`. Everything else works the same, but publishing
  means committing the file.

### Set up Neon

1. Create a free project at <https://neon.tech>.
2. Dashboard → **Connection string** → copy the **POOLED** connection
   string (its host contains `-pooler`). Example:
   `postgresql://user:pass@ep-cool-name-123-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require`
3. Put it in `.env.local` in the project root (never commit this file):

   ```bash
   cp .env.example .env.local
   # edit .env.local:
   # DATABASE_URL=postgresql://…-pooler…?sslmode=require
   # ADMIN_PASSWORD=your-admin-password
   # MCP_TOKEN=any-long-random-string
   ```

4. Create the tables and seed them with your current content:

   ```bash
   npm run db:setup
   ```

   This creates two tables (safe to re-run):
   - `content` — the single JSONB document with all portfolio content
   - `content_revisions` — automatic snapshot of the previous version on
     **every** save (last 50 kept), so any change can be rolled back

---

## 2. Connect the local (stdio) server

The stdio server binary is `mcp/dist/mcp/server.js`. It reads `DATABASE_URL`
from the environment **or from the repo's `.env.local`**, so once your
`.env.local` is set up there is nothing else to configure.

### Claude Desktop

`~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or
`%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "portfolio": {
      "command": "node",
      "args": ["/absolute/path/to/portfolio/mcp/dist/mcp/server.js"]
    }
  }
}
```

Use an **absolute** path. Restart Claude Desktop; a hammer/tools icon
appears and the six `portfolio` tools are listed under it.

### Claude Code

The repo already contains a project-level `.mcp.json` — opening the project
and approving the `portfolio` server is enough. Or install explicitly:

```bash
claude mcp add portfolio -- node /absolute/path/to/portfolio/mcp/dist/mcp/server.js
```

### Cursor / Windsurf

Settings → MCP → Add MCP server (or rely on the included `.mcp.json`):

```json
{ "mcpServers": { "portfolio": { "command": "node", "args": ["mcp/dist/mcp/server.js"] } } }
```

---

## 3. Connect the remote (HTTP) server — update the deployed site

The Next.js app itself exposes the same tools at **`POST /api/mcp`**,
protected by a bearer token. This is the mode that lets you update the
**live, deployed** portfolio from any AI client, on any machine.

1. Deploy the app with these environment variables set (see the README's
   deployment section): `DATABASE_URL`, `MCP_TOKEN`, `ADMIN_PASSWORD`.
2. In your MCP client, add a *remote* server:

   - **URL:** `https://your-domain.com/api/mcp`
   - **Header:** `Authorization: Bearer <your MCP_TOKEN>`

   (Claude Desktop → Settings → Connectors → *Add custom connector*;
   Cursor → MCP → *Add server*, type HTTP.)
3. Smoke-test from a terminal:

   ```bash
   curl -s https://your-domain.com/api/mcp \
     -H "Authorization: Bearer $MCP_TOKEN" \
     -H 'Content-Type: application/json' \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

   You should get the eight tools back. Without the token the endpoint
   answers `401`; it answers `401` as well if `MCP_TOKEN` is not set on the
   server at all.

---

## 4. The tools

| Tool | What it does |
| --- | --- |
| `list_sections` | Cheap orientation: every section with its type/size and item titles (~200 tokens). Call this first |
| `get_portfolio` | Compact JSON read. `path` (dot-path, e.g. `profile.name`, `projects.items.0`) reads a tiny slice; `section` reads one section; nothing = everything (large). `pretty: true` indents |
| `search_portfolio` | Find where a text lives without reading everything: returns `dot-path<TAB>value` matches |
| `update_portfolio` | Deep-merge a JSON `patch` (objects merge, **arrays are replaced wholesale**, `null` clears an optional field). Optional `path` merges into a dot-path so you only send the changed slice. Schema-validated; unknown/typo keys rejected; every save snapshots the replaced version |
| `upload_media` | Copy a local file (≤5 MB) into `public/uploads/`. `kind`: `avatar`/`cover`/`project`/`image` (png/jpg/webp), `cv` (pdf), `doc` (pdf/md/txt — project documents), `diagram` (png/jpg/webp/svg — HLDs, architecture charts) |
| `list_media` | List files already in `public/uploads/` |
| `list_revisions` | Recent saved versions (newest first) with who/when/size |
| `restore_revision` | Roll content back to a revision `id`. The current version is snapshotted first, so restores are themselves undoable |

### Token efficiency (why your AI bills less now)

The tools are built so the model rarely reads the whole document. Real
numbers for this content:

| Call | Cost |
| --- | --- |
| whole document, pretty (old default) | ~3,470 tokens |
| whole document, compact | ~2,480 tokens |
| `list_sections` (orient first) | ~210 tokens |
| `get_portfolio` one section | ~110 tokens |
| `get_portfolio` one dot-path (`profile.name`) | ~4 tokens |

Typical edit flow: `list_sections` → `search_portfolio` or a small
`get_portfolio path=…` → one targeted `update_portfolio` with `path=…`.
That's a few hundred tokens instead of thousands.

Useful knowledge for prompting:

- Lists (projects, skills, stats, highlights…) are **replaced, not merged**:
  to add one item, say “add X to my projects” and the assistant will send the
  full updated list — it reads first, then writes.
- `null` clears an optional field (“remove the overview from my RAG project”).
- Image/document paths in content are site paths (`/uploads/…` for uploaded
  files, `/images/…` or `/projects/…` for files committed under `public/`).

### Project detail pages & documents

Each featured project has a detail page at `/projects/<slug>` with tabs:
**Overview**, **Requirements** (functional / non-functional), **Docs &
Diagrams** (your uploaded PDFs and images, PDFs rendered inline), and
**Code structure** (live file tree from the project's GitHub repo). The
project card on the home page links there automatically.

To fill a project's docs (admin editor → Projects, or via MCP):

1. Upload the file — admin's per-project “Documents & diagrams” fields, or
   `upload_media` with kind `doc` (PDF/MD/TXT) or `diagram` (PNG/JPG/SVG).
2. Attach it to the project — admin fields again, or a path-targeted patch:

   ```json
   {"path": "projects.items.0",
    "patch": {"overview": "…",
              "requirements": {"functional": ["…"], "nonFunctional": ["…"]},
              "documents": [{"label": "HLD", "kind": "pdf", "path": "/uploads/doc-173….pdf"}]}}
   ```

3. The `slug` field (optional) pins the URL; otherwise it comes from the
   title. `codeRepo` overrides which GitHub repo the Code-structure tab
   shows (defaults to the project link). Repos must be public.

---

## 5. How an update flows

1. Your assistant calls `update_portfolio` with a patch.
2. The patch is merged and validated (schema + unknown-key check).
3. Valid → saved to the **database** (or the JSON file in file mode), the
   replaced version goes into `content_revisions`.
4. The site renders server-side per request with a ~2 s cache, so the new
   content is live on `npm run dev`, `npm start` and your deployment within
   a couple of seconds — **no restart, no rebuild**.
5. Uploading new images/CV files: those are files, not database rows. On a
   server you control (VPS/Render/Docker, `npm start`), `upload_media` writes
   `public/uploads/` directly. On Vercel the filesystem is read-only — commit
   the file to the repo (or add object storage), then reference it.

Publishing for the *long term* = git. Database content lives in Neon (safe),
but the code, committed images and the JSON seed file should be pushed. In
file mode, push `src/data/portfolio.json` after editing.

---

## 6. Prompts to try

```
Show me my current projects.
Add a project: "Realtime RAG Chat", stack FastAPI, LangGraph, WebSockets, Kafka,
repo https://github.com/imran/rag-chat, cover /images/rag-chat.png.
In skill sections, replace the Kafka card with Ktor — "Async client-server framework".
Update my availability line to "Open to full-time roles from March 2026".
Upload ~/Documents/Imran-Shahadat-CV-2026.pdf as the CV and update the Download CV button.
Upload ~/Desktop/rag-platform-hld.pdf and ~/Desktop/architecture.png and attach them
to the RAG platform project as documents, then write 5 functional requirements for it.
What content changed recently? Show the revisions, then roll back the last one.
```

---

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `relation "content" does not exist` | Run `npm run db:setup` against the same `DATABASE_URL` |
| `The content table is empty — run npm run db:setup` | Same — the table exists but wasn't seeded |
| `password authentication failed` / SSL errors | Check the connection string; Neon needs the pooled URL ending in `?sslmode=require` |
| The MCP client doesn't show the tools | Local: check the absolute path in the config and run `npm run mcp:build`. Remote: check the URL, the `Authorization` header, and that `MCP_TOKEN` is set on the server |
| `401 Unauthorized` from `/api/mcp` | Token mismatch, missing header, or `MCP_TOKEN` unset on the deployment |
| `list_revisions` says revisions need Postgres | You're in file mode — set `DATABASE_URL` and run `npm run db:setup` |
| An edit “did nothing” | Wait ~2 s (render cache), confirm the client is pointed at the same `DATABASE_URL` as the server, and check `updated_by` via `list_revisions` |
| Where do errors from a rejected patch come from? | The tool returns a precise message (`path: problem`) — paste it back to the assistant; it will fix the patch |

## 8. Security notes

- `MCP_TOKEN` and `ADMIN_PASSWORD` are secrets — treat them like passwords;
  never commit `.env.local`.
- Anyone with your `MCP_TOKEN` can edit your content; rotate it if leaked.
- Serve the remote endpoint over HTTPS only (all major hosts do this by
  default).
- The database holds content only — no end-user data — so a Neon free-tier
  project is more than enough for a portfolio.
