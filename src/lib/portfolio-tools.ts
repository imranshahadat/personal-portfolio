/**
 * Portfolio MCP tool core.
 *
 * One implementation of the MCP tools, shared by two transports:
 *  - the local stdio server (mcp/server.ts, compiled to mcp/dist/) and
 *  - the remote HTTP endpoint (src/app/api/mcp/route.ts, bearer-token auth).
 *
 * Reads/writes go through ./storage, so tools edit the Neon database when
 * DATABASE_URL is set, and src/data/portfolio.json otherwise.
 *
 * The tools are designed to be TOKEN-EFFICIENT: reads default to compact
 * (single-line) JSON, can target a dot-path (`profile.name`), and there
 * are cheap orient/search tools so the model rarely needs the whole
 * document.
 */
import { promises as fs } from 'fs';
import path from 'path';
import {
    getContent,
    saveContent,
    listRevisions,
    restoreRevision,
    projectRoot,
    StorageValidationError,
} from './storage';
import { PortfolioContent } from './schema';

export interface ToolDefinition {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
}

export interface ToolResult {
    content: { type: 'text'; text: string }[];
    isError?: boolean;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const EXT_BY_KIND: Record<string, string[]> = {
    image: ['.png', '.jpg', '.jpeg', '.webp'],
    avatar: ['.png', '.jpg', '.jpeg', '.webp'],
    cover: ['.png', '.jpg', '.jpeg', '.webp'],
    project: ['.png', '.jpg', '.jpeg', '.webp'],
    cv: ['.pdf'],
    doc: ['.pdf', '.md', '.txt'],
    diagram: ['.png', '.jpg', '.jpeg', '.webp', '.svg'],
};

const SNIPPET_MAX = 140;

export function uploadDir(): string {
    return path.join(projectRoot(), 'public', 'uploads');
}

// Objects merge key-by-key; arrays are replaced wholesale; a `null` patch
// value removes the key (the content schema has no nullable fields, so
// null unambiguously means "clear this optional field").
function deepMerge(base: unknown, patch: unknown): unknown {
    if (Array.isArray(patch)) return [...patch];
    if (patch !== null && typeof patch === 'object') {
        const merged: Record<string, unknown> = {
            ...(base !== null && typeof base === 'object' && !Array.isArray(base)
                ? (base as Record<string, unknown>)
                : {}),
        };
        for (const [key, value] of Object.entries(patch as object)) {
            if (value === null) {
                delete merged[key];
            } else {
                merged[key] = deepMerge(merged[key], value);
            }
        }
        return merged;
    }
    return patch;
}

function textResult(text: string, isError = false): ToolResult {
    return { content: [{ type: 'text', text }], isError };
}

/** Resolve a dot-path like `projects.items.0.title` inside the content. */
function resolvePath(
    root: unknown,
    dotPath: string
): { ok: true; value: unknown } | { ok: false; error: string } {
    const parts = dotPath.split('.').filter(Boolean);
    let current: unknown = root;
    for (const part of parts) {
        if (current === null || typeof current !== 'object') {
            return {
                ok: false,
                error: `"${dotPath}" is not navigable: "${part}" is inside a scalar.`,
            };
        }
        if (Array.isArray(current)) {
            const index = Number(part);
            if (!Number.isInteger(index) || index < 0 || index >= current.length) {
                return {
                    ok: false,
                    error: `Index "${part}" is out of range (array has ${current.length} items).`,
                };
            }
            current = current[index];
        } else if (!(part in (current as Record<string, unknown>))) {
            return {
                ok: false,
                error: `Unknown key "${part}". Available keys here: ${
                    Object.keys(current as Record<string, unknown>).join(', ') || '(none)'
                }.`,
            };
        } else {
            current = (current as Record<string, unknown>)[part];
        }
    }
    return { ok: true, value: current };
}

/** Merge `updater(existing)` at a dot-path without touching sibling data. */
function setAtPath(
    root: unknown,
    dotPath: string,
    updater: (existing: unknown) => unknown
): unknown {
    const parts = dotPath.split('.').filter(Boolean);
    const clone = JSON.parse(JSON.stringify(root));
    let cursor: Record<string, unknown> | unknown[] = clone as never;
    for (let i = 0; i < parts.length - 1; i++) {
        cursor = Array.isArray(cursor)
            ? (cursor[Number(parts[i])] as never)
            : ((cursor as Record<string, unknown>)[parts[i]] as never);
    }
    const last = parts[parts.length - 1];
    const existing = Array.isArray(cursor)
        ? (cursor as unknown[])[Number(last)]
        : (cursor as Record<string, unknown>)[last];
    if (Array.isArray(cursor)) {
        (cursor as unknown[])[Number(last)] = updater(existing);
    } else {
        (cursor as Record<string, unknown>)[last] = updater(existing);
    }
    return clone;
}

/** Compact summary of one top-level section (a few tokens each). */
function summarizeSection(section: string, value: unknown): string {
    if (Array.isArray(value)) {
        const items = value
            .slice(0, 8)
            .map((item) => String((item as Record<string, unknown>)?.title ?? (item as Record<string, unknown>)?.label ?? '?'))
            .join(' | ');
        return `${section}: array(${value.length}) [${items}]`;
    }
    if (value !== null && typeof value === 'object') {
        const obj = value as Record<string, unknown>;
        if (Array.isArray(obj.items)) {
            const items = (obj.items as Record<string, unknown>[])
                .slice(0, 8)
                .map((item) => String(item?.title ?? item?.label ?? '?'))
                .join(' | ');
            return `${section}: object with items(${(obj.items as unknown[]).length}) [${items}]`;
        }
        return `${section}: object {${Object.keys(obj).join(', ')}}`;
    }
    return `${section}: ${JSON.stringify(value)}`;
}

/** Walk the content tree and return `path<TAB>value` lines for matches. */
function searchContent(root: unknown, query: string, limit: number): string[] {
    const needle = query.toLowerCase();
    const matches: string[] = [];
    const walk = (value: unknown, pathSoFar: string) => {
        if (matches.length >= limit) return;
        if (typeof value === 'string') {
            if (value.toLowerCase().includes(needle)) {
                const snippet =
                    value.length > SNIPPET_MAX ? `${value.slice(0, SNIPPET_MAX)}…` : value;
                matches.push(`${pathSoFar}\t${snippet}`);
            }
            return;
        }
        if (Array.isArray(value)) {
            value.forEach((item, index) => {
                if (matches.length < limit) walk(item, `${pathSoFar}.${index}`);
            });
            return;
        }
        if (value !== null && typeof value === 'object') {
            for (const [key, child] of Object.entries(value)) {
                if (matches.length >= limit) return;
                walk(child, `${pathSoFar}.${key}`);
            }
        }
    };
    walk(root, '');
    return matches;
}

export const TOOLS: ToolDefinition[] = [
    {
        name: 'list_sections',
        description:
            'Cheap overview of the portfolio content: every section with its type/size and item titles. Call this first to orient, then read or update only what you need.',
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'get_portfolio',
        description:
            'Read portfolio content as compact JSON. Params: `path` (dot-path, e.g. "profile", "projects.items.0", "profile.name" — preferred, small) or `section` (top-level name) or nothing for everything (large!). `pretty: true` formats with indentation.',
        inputSchema: {
            type: 'object',
            properties: {
                path: {
                    type: 'string',
                    description: 'Dot-path into the content, e.g. projects.items.0.title.',
                },
                section: {
                    type: 'string',
                    description: 'Top-level section name (alternative to path).',
                },
                pretty: { type: 'boolean', description: 'Pretty-print the JSON (default compact).' },
            },
        },
    },
    {
        name: 'search_portfolio',
        description:
            'Find where a text appears in the content without reading everything: returns up to `limit` matches as "dot-path<TAB>value". Use before updating a specific item.',
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Case-insensitive text to find.' },
                limit: { type: 'number', description: 'Max matches (default 12).' },
            },
            required: ['query'],
        },
    },
    {
        name: 'update_portfolio',
        description:
            'Edit content with a deep-merge JSON `patch` (objects merge, arrays are replaced wholesale). Optional `path` targets a dot-path so you can send only the changed slice (cheap): {"path":"projects.items.0","patch":{"title":"New"}}. Validated against the schema before saving; unknown keys rejected; the replaced version is kept as a revision (undo: restore_revision).',
        inputSchema: {
            type: 'object',
            properties: {
                patch: {
                    type: 'object',
                    description: 'Partial JSON to merge at `path` (or at the root).',
                },
                path: { type: 'string', description: 'Optional dot-path to merge into, e.g. projects.items.0.' },
            },
            required: ['patch'],
        },
    },
    {
        name: 'upload_media',
        description:
            'Copy a local file into public/uploads and return the web path for content. kind: avatar | cover | project | image (png/jpg/webp) | cv (pdf) | doc (pdf/md/txt — project documents) | diagram (png/jpg/webp/svg). Max 5 MB. Reads a file from the machine running the MCP client.',
        inputSchema: {
            type: 'object',
            properties: {
                source_path: {
                    type: 'string',
                    description: 'Absolute path (or relative to the project root) of the file to copy.',
                },
                kind: {
                    type: 'string',
                    enum: Object.keys(EXT_BY_KIND),
                    description: 'What the file is — controls allowed extensions.',
                },
            },
            required: ['source_path', 'kind'],
        },
    },
    {
        name: 'list_media',
        description: 'List files already in public/uploads with their sizes.',
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'list_revisions',
        description:
            'List recent saved versions (database mode): "id — date — author — bytes". Use restore_revision to roll back.',
        inputSchema: {
            type: 'object',
            properties: { limit: { type: 'number', description: 'How many (default 20).' } },
        },
    },
    {
        name: 'restore_revision',
        description:
            'Roll content back to a saved revision id (database mode). The current version is snapshotted first, so restores are undoable.',
        inputSchema: {
            type: 'object',
            properties: { id: { type: 'number', description: 'Revision id from list_revisions.' } },
            required: ['id'],
        },
    },
];

export async function callTool(
    name: string,
    args: Record<string, unknown>
): Promise<ToolResult> {
    try {
        switch (name) {
            case 'list_sections': {
                const content: PortfolioContent = await getContent();
                const lines = Object.entries(content).map(([section, value]) =>
                    summarizeSection(section, value)
                );
                return textResult(lines.join('\n'));
            }

            case 'get_portfolio': {
                const content: PortfolioContent = await getContent();
                const pretty = args.pretty === true;
                const asJson = (value: unknown) =>
                    textResult(JSON.stringify(value, null, pretty ? 2 : 0));

                const pathArg = typeof args.path === 'string' ? args.path.trim() : '';
                if (pathArg) {
                    const resolved = resolvePath(content, pathArg);
                    if (!resolved.ok) return textResult(resolved.error, true);
                    return asJson(resolved.value);
                }
                const section = String(args.section ?? '');
                if (section) {
                    if (!(section in content)) {
                        return textResult(
                            `Unknown section "${section}". Sections: ${Object.keys(content).join(', ')}`,
                            true
                        );
                    }
                    return asJson((content as Record<string, unknown>)[section]);
                }
                return asJson(content);
            }

            case 'search_portfolio': {
                const query = String(args.query ?? '').trim();
                if (!query) return textResult('query is required.', true);
                const limit = Math.max(1, Math.min(50, Number(args.limit ?? 12)));
                const content: PortfolioContent = await getContent();
                const matches = searchContent(content, query, limit);
                return textResult(
                    matches.length
                        ? `${matches.length} match(es):\n${matches.join('\n')}`
                        : `No matches for "${query}".`
                );
            }

            case 'update_portfolio': {
                const patch = args.patch;
                if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
                    return textResult('patch must be a JSON object.', true);
                }
                const current = await getContent();
                const pathArg = typeof args.path === 'string' ? args.path.trim() : '';
                let merged: unknown;
                if (pathArg) {
                    const resolved = resolvePath(current, pathArg);
                    if (!resolved.ok) return textResult(resolved.error, true);
                    merged = setAtPath(current, pathArg, (existing) =>
                        deepMerge(existing, patch)
                    );
                } else {
                    merged = deepMerge(current, patch);
                }
                try {
                    const saved = await saveContent(merged, 'mcp');
                    return textResult(
                        `Saved (${saved.mode === 'database' ? 'database, revision recorded' : 'portfolio.json'}). Live in ~2s.`
                    );
                } catch (error) {
                    if (error instanceof StorageValidationError) {
                        return textResult(error.message, true);
                    }
                    throw error;
                }
            }

            case 'upload_media': {
                const kind = String(args.kind || 'image');
                const allowed = EXT_BY_KIND[kind];
                if (!allowed) {
                    return textResult(
                        `Unknown kind "${kind}". Use: ${Object.keys(EXT_BY_KIND).join(', ')}.`,
                        true
                    );
                }
                const source = path.resolve(
                    projectRoot(),
                    String(args.source_path || '')
                );
                const ext = path.extname(source).toLowerCase();
                if (!allowed.includes(ext)) {
                    return textResult(
                        `"${ext}" is not allowed for kind "${kind}" (allowed: ${allowed.join(', ')}).`,
                        true
                    );
                }
                const stat = await fs.stat(source).catch(() => null);
                if (!stat || !stat.isFile()) {
                    return textResult(`File not found: ${source}`, true);
                }
                if (stat.size > MAX_UPLOAD_BYTES) {
                    return textResult('File is larger than 5 MB.', true);
                }
                await fs.mkdir(uploadDir(), { recursive: true });
                const fileName = `${kind}-${Date.now()}${ext}`;
                await fs.copyFile(source, path.join(uploadDir(), fileName));
                return textResult(`/uploads/${fileName}`);
            }

            case 'list_media': {
                const files = await fs.readdir(uploadDir()).catch(() => []);
                const lines: string[] = [];
                for (const file of files) {
                    const stat = await fs.stat(path.join(uploadDir(), file));
                    lines.push(`/uploads/${file} (${Math.round(stat.size / 1024)} KB)`);
                }
                return textResult(lines.length ? lines.join('\n') : '(no uploads yet)');
            }

            case 'list_revisions': {
                const limit = Math.max(1, Math.min(50, Number(args.limit ?? 20)));
                const revisions = await listRevisions(limit);
                if (revisions.length === 0) {
                    return textResult(
                        'No revisions yet — one is recorded on every save (update_portfolio, admin editor).'
                    );
                }
                const lines = revisions.map(
                    (r) => `#${r.id} — ${r.created_at} — ${r.updated_by ?? '?'} — ${r.bytes}B`
                );
                return textResult(lines.join('\n'));
            }

            case 'restore_revision': {
                const id = Number(args.id);
                if (!Number.isInteger(id) || id <= 0) {
                    return textResult('id must be a revision number from list_revisions.', true);
                }
                const saved = await restoreRevision(id, 'mcp');
                return textResult(
                    `Restored revision #${id} (${saved.mode}). The replaced version was snapshotted — undoable.`
                );
            }

            default:
                return textResult(
                    `Unknown tool "${name}". Available: ${TOOLS.map((t) => t.name).join(', ')}.`,
                    true
                );
        }
    } catch (error) {
        return textResult(String(error), true);
    }
}
