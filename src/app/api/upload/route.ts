import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { verifySessionToken } from '@/lib/auth';
import { SESSION_COOKIE } from '@/lib/auth';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

// kind → allowed MIME types. `doc` and `diagram` feed the project detail
// pages (requirements docs, HLDs, architecture diagrams…).
const TYPES_BY_KIND: Record<string, Record<string, string>> = {
    image: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' },
    avatar: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' },
    cover: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' },
    project: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' },
    cv: { 'application/pdf': 'pdf' },
    doc: {
        'application/pdf': 'pdf',
        'text/markdown': 'md',
        'text/plain': 'txt',
    },
    diagram: {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/webp': 'webp',
        'image/svg+xml': 'svg',
    },
};

const KINDS = Object.keys(TYPES_BY_KIND);

export async function POST(req: NextRequest) {
    if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let form: FormData;
    try {
        form = await req.formData();
    } catch {
        return NextResponse.json(
            { ok: false, error: 'Expected multipart form data.' },
            { status: 400 }
        );
    }

    const file = form.get('file');
    const kind = String(form.get('kind') || 'image');
    if (!(file instanceof File)) {
        return NextResponse.json(
            { ok: false, error: 'No file uploaded.' },
            { status: 400 }
        );
    }
    const types = TYPES_BY_KIND[kind];
    if (!types) {
        return NextResponse.json(
            { ok: false, error: `kind must be one of: ${KINDS.join(', ')}` },
            { status: 400 }
        );
    }
    if (file.size > MAX_SIZE) {
        return NextResponse.json(
            { ok: false, error: 'File is larger than 5 MB.' },
            { status: 400 }
        );
    }

    // Some browsers send generic types for md/txt/svg; fall back to the
    // file extension when the MIME type is missing.
    const extFromName = path.extname(file.name || '').slice(1).toLowerCase();
    const extension =
        types[file.type] ?? (extFromName && Object.values(types).includes(extFromName) ? extFromName : null);

    if (!extension) {
        return NextResponse.json(
            {
                ok: false,
                error: `Allowed types for "${kind}": ${Object.entries(types)
                    .map(([mime, ext]) => `${mime} (.${ext})`)
                    .join(', ')}.`,
            },
            { status: 400 }
        );
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const fileName = `${kind}-${Date.now()}.${extension}`;
    await fs.writeFile(
        path.join(UPLOAD_DIR, fileName),
        Buffer.from(await file.arrayBuffer())
    );

    return NextResponse.json({ ok: true, path: `/uploads/${fileName}` });
}
