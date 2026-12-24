import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken, SESSION_COOKIE } from '@/lib/auth';
import {
    getContent,
    saveContent,
    storageMode,
    StorageValidationError,
} from '@/lib/content';

function isAuthed(req: NextRequest) {
    return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}

// Latest saved content for the /admin editor — from the database when
// DATABASE_URL is set, otherwise src/data/portfolio.json.
export async function GET(req: NextRequest) {
    if (!isAuthed(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const content = await getContent();
        return NextResponse.json(content);
    } catch (error) {
        return NextResponse.json(
            { error: String(error) },
            { status: storageMode() === 'database' ? 500 : 404 }
        );
    }
}

// Validate and save edits made in /admin. Database mode: the change is
// stored in Postgres (with a revision snapshot) and served within ~2s by
// the running site. File mode: src/data/portfolio.json is updated; commit
// & push it to publish on your deployment.
export async function PUT(req: NextRequest) {
    if (!isAuthed(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
        return NextResponse.json(
            { ok: false, error: 'Request body must be a JSON object with the full content.' },
            { status: 400 }
        );
    }

    try {
        const saved = await saveContent(body, 'admin-editor');
        return NextResponse.json({ ok: true, mode: saved.mode });
    } catch (error) {
        if (error instanceof StorageValidationError) {
            return NextResponse.json(
                { ok: false, error: error.message },
                { status: 400 }
            );
        }
        throw error;
    }
}
