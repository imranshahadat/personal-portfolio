import { NextRequest, NextResponse } from 'next/server';
import {
    SESSION_COOKIE,
    SESSION_COOKIE_OPTIONS,
    passwordMatches,
    sessionToken,
    verifySessionToken,
} from '@/lib/auth';

export async function GET(req: NextRequest) {
    return NextResponse.json({
        authed: verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value),
        configured: Boolean(process.env.ADMIN_PASSWORD),
    });
}

export async function POST(req: NextRequest) {
    if (!process.env.ADMIN_PASSWORD) {
        return NextResponse.json(
            {
                ok: false,
                error:
                    'ADMIN_PASSWORD is not set. Add ADMIN_PASSWORD=your-password to a .env.local file in the project root and restart the dev server.',
            },
            { status: 500 }
        );
    }

    const body = await req.json().catch(() => null);
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!passwordMatches(password)) {
        return NextResponse.json(
            { ok: false, error: 'Wrong password.' },
            { status: 401 }
        );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(
        SESSION_COOKIE,
        sessionToken(password),
        SESSION_COOKIE_OPTIONS
    );
    return response;
}

export async function DELETE() {
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, '', {
        ...SESSION_COOKIE_OPTIONS,
        maxAge: 0,
    });
    return response;
}
