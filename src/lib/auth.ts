import { createHmac, timingSafeEqual } from 'crypto';

export const SESSION_COOKIE = 'admin_session';

// The password lives in .env.local (ADMIN_PASSWORD=...). The session cookie is
// an HMAC of the password — verifying it never exposes the password itself.
export function sessionToken(password: string): string {
    return createHmac('sha256', password).update('portfolio-admin-v1').digest('hex');
}

export function verifySessionToken(token: string | undefined): boolean {
    const password = process.env.ADMIN_PASSWORD;
    if (!password || !token) return false;
    const expected = Buffer.from(sessionToken(password));
    const provided = Buffer.from(token);
    return (
        expected.length === provided.length && timingSafeEqual(expected, provided)
    );
}

export function passwordMatches(candidate: string): boolean {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) return false;
    const expected = Buffer.from(password);
    const provided = Buffer.from(candidate);
    return (
        expected.length === provided.length && timingSafeEqual(expected, provided)
    );
}

export const SESSION_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'strict' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
};
