/**
 * Remote MCP endpoint — POST /api/mcp
 *
 * Exposes the same portfolio tools as the local stdio server over HTTP, so
 * an AI assistant can update the deployed site. Statelessly implements the
 * MCP JSON-RPC surface (initialize / notifications/initialized / ping /
 * tools/list / tools/call): every POST is self-contained, which works on
 * any hosting platform including serverless.
 *
 * Auth: `Authorization: Bearer <MCP_TOKEN>` (MCP_TOKEN in the environment).
 * Without MCP_TOKEN set, every request is rejected.
 */
import { NextRequest, NextResponse } from 'next/server';
import { TOOLS, callTool } from '@/lib/portfolio-tools';

export const dynamic = 'force-dynamic';

const SERVER_INFO = { name: 'portfolio', version: '2.0.0' };

interface JsonRpcRequest {
    jsonrpc?: string;
    id?: number | string | null;
    method?: string;
    params?: { name?: string; arguments?: Record<string, unknown> };
}

function rpcResult(id: JsonRpcRequest['id'], result: unknown) {
    return { jsonrpc: '2.0', id: id ?? null, result };
}

function rpcError(
    id: JsonRpcRequest['id'],
    code: number,
    message: string,
    status = 200
) {
    return NextResponse.json(
        { jsonrpc: '2.0', id: id ?? null, error: { code, message } },
        { status }
    );
}

export async function POST(req: NextRequest) {
    const token = process.env.MCP_TOKEN;
    const auth = req.headers.get('authorization') || '';
    if (!token || auth !== `Bearer ${token}`) {
        return NextResponse.json(
            {
                error:
                    'Unauthorized. Send header "Authorization: Bearer <MCP_TOKEN>" ' +
                    'with the MCP_TOKEN you configured in the environment (.env.local / host env).',
            },
            { status: 401 }
        );
    }

    let message: JsonRpcRequest;
    try {
        message = await req.json();
    } catch {
        return rpcError(null, -32700, 'Parse error: body must be one JSON-RPC message', 400);
    }

    const { id, method, params } = message;

    switch (method) {
        case 'initialize':
            return NextResponse.json(
                rpcResult(id, {
                    protocolVersion:
                        (params as { protocolVersion?: string } | undefined)
                            ?.protocolVersion ?? '2024-11-05',
                    capabilities: { tools: {} },
                    serverInfo: SERVER_INFO,
                })
            );

        case 'notifications/initialized':
            return new NextResponse(null, { status: 202 });

        case 'ping':
            return NextResponse.json(rpcResult(id, {}));

        case 'tools/list':
            return NextResponse.json(rpcResult(id, { tools: TOOLS }));

        case 'tools/call': {
            const name = String(params?.name ?? '');
            const args = (params?.arguments ?? {}) as Record<string, unknown>;
            const result = await callTool(name, args);
            return NextResponse.json(rpcResult(id, result));
        }

        default:
            return rpcError(id, -32601, `Method not found: ${method ?? '(none)'}`);
    }
}

export async function GET() {
    return NextResponse.json(
        {
            error:
                'This MCP endpoint accepts POST (JSON-RPC) with Authorization: Bearer <MCP_TOKEN>. ' +
                'Configure it in your MCP client as a remote server: URL https://<your-site>/api/mcp, header Authorization.',
        },
        { status: 405 }
    );
}

export async function DELETE() {
    // No sessions to terminate (stateless server).
    return new NextResponse(null, { status: 405 });
}
