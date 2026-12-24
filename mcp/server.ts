/**
 * Portfolio MCP server — local stdio transport.
 *
 * Thin shell: the actual tools live in src/lib/portfolio-tools.ts and are
 * shared with the remote HTTP endpoint (src/app/api/mcp/route.ts).
 *
 * The tools edit the Neon database when DATABASE_URL is set (in the env or
 * in the repo's .env.local), otherwise src/data/portfolio.json.
 *
 * Build & run:  npm run mcp:build && node mcp/dist/mcp/server.js
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { promises as fs } from 'fs';
import path from 'path';
import { TOOLS, callTool } from '../src/lib/portfolio-tools.js';

// Compiled output lives at mcp/dist/mcp/server.js → repo root is 3 levels up.
const ROOT = path.resolve(__dirname, '..', '..', '..');

// Anchor every file operation to the repo, no matter where the MCP client
// launched this process from.
process.env.PORTFOLIO_ROOT = process.env.PORTFOLIO_ROOT || ROOT;

// Pick up DATABASE_URL / ADMIN_PASSWORD from the repo's .env.local so the
// MCP client config doesn't need to duplicate environment variables.
// Runs before any tool call; the storage layer reads env lazily.
async function loadEnvLocal(): Promise<void> {
    try {
        const raw = await fs.readFile(path.join(ROOT, '.env.local'), 'utf8');
        for (const line of raw.split('\n')) {
            const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
            if (match && !(match[1] in process.env)) {
                process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
            }
        }
    } catch {
        // no .env.local — fine, real environment variables are enough
    }
}

async function main() {
    await loadEnvLocal();

    const server = new Server(
        { name: 'portfolio', version: '2.0.0' },
        { capabilities: { tools: {} } }
    );

    server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

    server.setRequestHandler(CallToolRequestSchema, async (request): Promise<any> => {
        const { name, arguments: args = {} } = request.params;
        return callTool(String(name), (args ?? {}) as Record<string, unknown>);
    });

    const transport = new StdioServerTransport();
    await server.connect(transport);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
