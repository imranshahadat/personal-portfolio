/**
 * GET /api/github-tree?repo=<owner/repo | github URL>[&ref=main]
 *
 * Fetches the repository file tree from the GitHub API for the project
 * detail pages ("Code structure" tab). Public repos only; results are
 * cached server-side for an hour to stay far away from the unauthenticated
 * rate limit (60 requests/hour per IP).
 */
import { NextRequest, NextResponse } from 'next/server';
import { githubRepoSlug } from '@/lib/slug';

export const dynamic = 'force-dynamic';

const MAX_ENTRIES = 3000;

interface GithubTreeEntry {
    path: string;
    type: string;
    size?: number;
}

interface GithubTreeResponse {
    sha?: string;
    truncated?: boolean;
    tree?: GithubTreeEntry[];
    message?: string;
}

export async function GET(req: NextRequest) {
    const repoParam = req.nextUrl.searchParams.get('repo') ?? '';
    const ref = req.nextUrl.searchParams.get('ref') || 'HEAD';
    const repo = githubRepoSlug(repoParam) ?? (/^[\w.-]+\/[\w.-]+$/.test(repoParam) ? repoParam : null);

    if (!repo) {
        return NextResponse.json(
            { ok: false, error: 'Pass ?repo=owner/repo (or a github.com URL).' },
            { status: 400 }
        );
    }

    const headers = {
        Accept: 'application/vnd.github+json',
        // GitHub requires a User-Agent on API requests.
        'User-Agent': 'portfolio-site',
    };

    let response: Response;
    try {
        response = await fetch(
            `https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
            { headers, next: { revalidate: 3600 } }
        );
    } catch {
        return NextResponse.json(
            { ok: false, error: 'Could not reach GitHub — try again later.' },
            { status: 502 }
        );
    }

    const data = (await response.json().catch(() => null)) as GithubTreeResponse | null;

    if (response.status === 404 || response.status === 401) {
        return NextResponse.json(
            { ok: false, error: `Repository "${repo}" not found or not public.` },
            { status: 404 }
        );
    }
    if (response.status === 403) {
        return NextResponse.json(
            {
                ok: false,
                error:
                    'GitHub API rate limit reached (60 requests/hour for anonymous clients). ' +
                    'The result is cached for an hour — try again shortly.',
            },
            { status: 429 }
        );
    }
    if (!response.ok || !data?.tree) {
        return NextResponse.json(
            { ok: false, error: data?.message || 'GitHub API error.' },
            { status: 502 }
        );
    }

    const entries = data.tree
        .filter((entry) => entry.type === 'blob' || entry.type === 'tree')
        .slice(0, MAX_ENTRIES)
        .map((entry) => ({
            path: entry.path,
            type: entry.type === 'tree' ? 'dir' : 'file',
            ...(entry.type === 'blob' && typeof entry.size === 'number'
                ? { size: entry.size }
                : {}),
        }));

    return NextResponse.json({
        ok: true,
        repo,
        truncated: data.truncated === true || data.tree.length > MAX_ENTRIES,
        count: entries.length,
        entries,
    });
}
