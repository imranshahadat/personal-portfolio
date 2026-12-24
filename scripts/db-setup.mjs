#!/usr/bin/env node
/**
 * Creates the portfolio tables in your Postgres/Neon database and seeds
 * them with the current src/data/portfolio.json (only if empty).
 *
 *   npm run db:setup          # reads DATABASE_URL from env or .env.local
 *
 * Safe to run more than once (CREATE TABLE IF NOT EXISTS, seed only when
 * the content table is empty).
 */
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client } from 'pg';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// DATABASE_URL can come from the environment or from .env.local.
let connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    const envFile = readFileSync(path.join(ROOT, '.env.local'), 'utf8')
        .split('\n')
        .find((line) => line.startsWith('DATABASE_URL='));
    if (envFile) {
        connectionString = envFile.slice('DATABASE_URL='.length).trim() || undefined;
    }
}
if (!connectionString) {
    console.error(
        'No DATABASE_URL found. Set it in the environment or in .env.local\n' +
            '(Neon dashboard → Connection string → copy the POOLED string, e.g.\n' +
            'postgresql://user:pass@ep-…-pooler.region.aws.neon.tech/neondb?sslmode=require)'
    );
    process.exit(1);
}

// Strip surrounding quotes (a common copy-paste slip) and sanity-check the
// shape so a wrapped/truncated paste fails with a helpful message instead
// of a cryptic DNS error.
connectionString = connectionString.trim().replace(/^["']|["']$/g, '');
let parsedUrl = null;
try {
    parsedUrl = new URL(connectionString);
} catch {
    console.error(
        'DATABASE_URL is not a valid URL. It must look like:\n' +
            '  postgresql://user:password@host/dbname?sslmode=require\n' +
            'Make sure it is ONE single line, starts with postgresql:// and\n' +
            'was not wrapped or truncated when pasted into .env.local.'
    );
    process.exit(1);
}
if (!parsedUrl.hostname.includes('.') && !/localhost|127\.0\.0\.1/.test(parsedUrl.hostname)) {
    console.error(
        `DATABASE_URL has a suspicious hostname "${parsedUrl.hostname}" — it should look\n` +
            'like "ep-xxxxx-pooler.region.aws.neon.tech". The string was probably\n' +
            'wrapped/truncated when pasted: put the WHOLE connection string on ONE\n' +
            'line in .env.local, without quotes or spaces.'
    );
    process.exit(1);
}
if (!/localhost|127\.0\.0\.1/.test(parsedUrl.hostname) && parsedUrl.searchParams.get('sslmode') !== 'require' && parsedUrl.searchParams.get('sslmode') !== 'verify-full') {
    console.error(
        '⚠ Remote database without ?sslmode=require — appending it for you.\n'
    );
    connectionString += (connectionString.includes('?') ? '&' : '?') + 'sslmode=require';
}

const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
const client = new Client({
    connectionString,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
});

const TABLE_DDL = [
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

try {
    await client.connect();
} catch (error) {
    if (error.code === 'ENOTFOUND') {
        console.error(
            `Could not resolve the database host "${parsedUrl.hostname}".\n` +
                'The connection string is wrong or incomplete. Re-copy the POOLED\n' +
                'connection string from the Neon dashboard and paste it as ONE line\n' +
                'in .env.local:\n' +
                '  DATABASE_URL=postgresql://user:password@ep-…-pooler.region.aws.neon.tech/neondb?sslmode=require\n' +
                'Check that the password (if it contains special characters) is URL-encoded,\n' +
                'and that nothing was lost when pasting (no line wrap, no quotes, no spaces).'
        );
    } else if (error.code === 'ECONNREFUSED') {
        console.error(
            `Connection refused at ${parsedUrl.host}. If this is a local database,\n` +
                'make sure Postgres is running and the port is correct.'
        );
    } else if (error.code === '28P01') {
        console.error(
            'Password authentication failed — check the username/password part of DATABASE_URL.'
        );
    } else {
        console.error(error);
    }
    process.exit(1);
}
try {
    for (const ddl of TABLE_DDL) {
        await client.query(ddl);
    }
    console.log('✓ Tables ready: content, content_revisions');

    const existing = await client.query('SELECT id FROM content WHERE id = 1');
    if (existing.rowCount === 0) {
        const seed = readFileSync(
            path.join(ROOT, 'src', 'data', 'portfolio.json'),
            'utf8'
        );
        await client.query(
            `INSERT INTO content (id, data, updated_by)
             VALUES (1, $1::jsonb, 'db:setup seed')`,
            [seed]
        );
        console.log('✓ Seeded content table from src/data/portfolio.json');
    } else {
        console.log('• Content table already has data — left untouched');
    }

    const count = await client.query(
        'SELECT (SELECT count(*) FROM content) AS content, (SELECT count(*) FROM content_revisions) AS revisions'
    );
    console.log(
        `✓ Database ready — content rows: ${count.rows[0].content}, revisions: ${count.rows[0].revisions}`
    );
    console.log('\nNext: restart your dev/prod server — it now reads content from this database.');
} finally {
    await client.end();
}
