/**
 * Content storage layer.
 *
 * Source of truth for the portfolio content, in one of two modes:
 *
 * 1. "database" — `DATABASE_URL` is set (Neon Postgres or any Postgres).
 *    Content lives in the `content` table (single JSONB document); every
 *    save snapshots the previous version into `content_revisions`.
 *    Run `npm run db:setup` once to create the tables and seed them.
 *
 * 2. "file" — no `DATABASE_URL`: content is `src/data/portfolio.json`,
 *    exactly as before. Good for quick local edits without a database.
 *
 * Both modes serve the same zod-validated document, so pages, the admin
 * editor, the admin API and the MCP servers all share one code path.
 */
import { promises as fs } from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { contentSchema, PortfolioContent, unknownKeyPaths } from './schema';

// The MCP stdio server compiles to mcp/dist/mcp/ and may be launched with
// any working directory, so every file path is anchored here.
export function projectRoot(): string {
    return process.env.PORTFOLIO_ROOT || process.cwd();
}

function contentFilePath(): string {
    return path.join(projectRoot(), 'src', 'data', 'portfolio.json');
}

export type StorageMode = 'database' | 'file';

export function storageMode(): StorageMode {
    return process.env.DATABASE_URL ? 'database' : 'file';
}

/* ------------------------------------------------------------------ */
/* Database mode                                                       */
/* ------------------------------------------------------------------ */

// Created lazily on first use so that environment variables loaded by the
// MCP stdio server (from .env.local) are already in place.
let pool: Pool | null = null;

function getPool(): Pool | null {
    if (!process.env.DATABASE_URL) {
        return null;
    }
    if (!pool) {
        pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 3,
            // Neon and other hosted Postgres instances require TLS; local
            // clusters (localhost) do not.
            ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)
                ? undefined
                : { rejectUnauthorized: false },
        });
    }
    return pool;
}

export const REVISIONS_TO_KEEP = 50;

export const TABLE_DDL = [
    `CREATE TABLE IF NOT EXISTS content (
        id integer PRIMARY KEY,
        data jsonb NOT NULL,
        updated_by text,
        updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS content_revisions (
        id serial PRIMARY KEY,
        data jsonb NOT NULL,
        updated_by text,
        created_at timestamptz NOT NULL DEFAULT now()
    )`,
];

/* ------------------------------------------------------------------ */
/* Validation (shared by admin API, MCP tools, storage)                */
/* ------------------------------------------------------------------ */

export type ValidationResult =
    | { ok: true; data: PortfolioContent }
    | { ok: false; error: string };

export function validateContent(raw: unknown): ValidationResult {
    const parsed = contentSchema.safeParse(raw);
    if (!parsed.success) {
        return {
            ok: false,
            error:
                'Validation failed — nothing was saved.\n' +
                parsed.error.issues
                    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
                    .join('\n'),
        };
    }
    // Zod strips keys that are not in the schema; for an editable content
    // file that would silently discard typos, so reject them instead.
    const unknownKeys = unknownKeyPaths(raw, parsed.data);
    if (unknownKeys.length > 0) {
        return {
            ok: false,
            error:
                'These keys are not part of the portfolio schema and would be ' +
                'dropped — nothing was saved. Fix or remove them:\n' +
                unknownKeys.join('\n'),
        };
    }
    return { ok: true, data: parsed.data };
}

/* ------------------------------------------------------------------ */
/* Read                                                                */
/* ------------------------------------------------------------------ */

// DB mode: short TTL so page views during a burst don't all hit Postgres,
// while admin/MCP edits still appear within ~2 seconds.
const DB_CACHE_TTL_MS = 2000;
let dbCache: { at: number; content: PortfolioContent } | null = null;
let fileCache: { mtimeMs: number; content: PortfolioContent } | null = null;

export function clearContentCache(): void {
    dbCache = null;
    fileCache = null;
}

export async function getContent(): Promise<PortfolioContent> {
    const db = getPool();
    if (db) {
        if (dbCache && Date.now() - dbCache.at < DB_CACHE_TTL_MS) {
            return dbCache.content;
        }
        const rows = await db.query<{ data: PortfolioContent }>(
            'SELECT data FROM content WHERE id = 1'
        );
        if (rows.rowCount === 0) {
            throw new Error(
                'The content table is empty — run `npm run db:setup` to seed it.'
            );
        }
        const parsed = contentSchema.safeParse(rows.rows[0].data);
        if (!parsed.success) {
            throw new Error(
                'The content stored in the database is invalid: ' +
                    parsed.error.issues
                        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
                        .join('; ')
            );
        }
        dbCache = { at: Date.now(), content: parsed.data };
        return dbCache.content;
    }

    const stat = await fs.stat(contentFilePath());
    if (fileCache && fileCache.mtimeMs === stat.mtimeMs) {
        return fileCache.content;
    }
    const raw = JSON.parse(await fs.readFile(contentFilePath(), 'utf8'));
    const parsed = contentSchema.safeParse(raw);
    if (!parsed.success) {
        throw new Error(
            'Invalid src/data/portfolio.json: ' +
                parsed.error.issues
                    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
                    .join('; ')
        );
    }
    fileCache = { mtimeMs: stat.mtimeMs, content: parsed.data };
    return fileCache.content;
}

/* ------------------------------------------------------------------ */
/* Write                                                               */
/* ------------------------------------------------------------------ */

export interface SaveResult {
    mode: StorageMode;
    savedAt: string;
}

export async function saveContent(
    raw: unknown,
    updatedBy: string
): Promise<SaveResult> {
    const validated = validateContent(raw);
    if (!validated.ok) {
        throw new StorageValidationError(validated.error);
    }
    const data = validated.data;

    const db = getPool();
    if (db) {
        const client = await db.connect();
        try {
            await client.query('BEGIN');
            // Snapshot the version being replaced so any save can be undone.
            await client.query(
                `INSERT INTO content_revisions (data, updated_by)
                 SELECT data, $1 FROM content WHERE id = 1`,
                [updatedBy]
            );
            await client.query(
                `INSERT INTO content (id, data, updated_by)
                 VALUES (1, $1::jsonb, $2)
                 ON CONFLICT (id) DO UPDATE
                 SET data = EXCLUDED.data,
                     updated_by = EXCLUDED.updated_by,
                     updated_at = now()`,
                [JSON.stringify(data), updatedBy]
            );
            await client.query(
                `DELETE FROM content_revisions
                 WHERE id NOT IN (
                     SELECT id FROM content_revisions
                     ORDER BY id DESC LIMIT $1
                 )`,
                [REVISIONS_TO_KEEP]
            );
            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
        clearContentCache();
        return { mode: 'database', savedAt: new Date().toISOString() };
    }

    // File mode: keep a one-step backup next to the file, then write.
    const filePath = contentFilePath();
    const previous = await fs.readFile(filePath, 'utf8').catch(() => null);
    if (previous !== null) {
        await fs.writeFile(
            path.join(path.dirname(filePath), 'portfolio.backup.json'),
            previous,
            'utf8'
        );
    }
    await fs.writeFile(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    clearContentCache();
    return { mode: 'file', savedAt: new Date().toISOString() };
}

export class StorageValidationError extends Error {}

/* ------------------------------------------------------------------ */
/* Revisions (database mode)                                           */
/* ------------------------------------------------------------------ */

export interface RevisionInfo {
    id: number;
    updated_by: string | null;
    created_at: string;
    bytes: number;
}

export async function listRevisions(limit = 20): Promise<RevisionInfo[]> {
    const db = getPool();
    if (!db) {
        throw new Error(
            'Revisions are stored in Postgres. Set DATABASE_URL (and run `npm run db:setup`) to enable them.'
        );
    }
    const rows = await db.query<{
        id: number;
        updated_by: string | null;
        created_at: Date;
        bytes: string;
    }>(
        `SELECT id, updated_by, created_at,
                octet_length(data::text) AS bytes
         FROM content_revisions
         ORDER BY id DESC
         LIMIT $1`,
        [limit]
    );
    return rows.rows.map((row) => ({
        id: row.id,
        updated_by: row.updated_by,
        created_at: row.created_at.toISOString(),
        bytes: Number(row.bytes),
    }));
}

export async function restoreRevision(
    id: number,
    updatedBy: string
): Promise<SaveResult> {
    const db = getPool();
    if (!db) {
        throw new Error(
            'Revisions are stored in Postgres. Set DATABASE_URL (and run `npm run db:setup`) to enable them.'
        );
    }
    const rows = await db.query<{ data: unknown }>(
        'SELECT data FROM content_revisions WHERE id = $1',
        [id]
    );
    if (rows.rowCount === 0) {
        throw new Error(`Revision ${id} not found. Use list_revisions to see available ones.`);
    }
    return saveContent(rows.rows[0].data, `${updatedBy}:restore`);
}
