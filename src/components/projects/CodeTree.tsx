'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import {
    ChevronDown,
    ChevronRight,
    FileCode,
    FileText,
    Folder,
    FolderOpen,
} from 'lucide-react';

interface TreeEntry {
    path: string;
    type: 'dir' | 'file';
    size?: number;
}

interface TreeNode {
    name: string;
    type: 'dir' | 'file';
    size?: number;
    children: TreeNode[];
}

/** Build a nested tree from GitHub's flattened recursive tree listing. */
function buildTree(entries: TreeEntry[]): TreeNode[] {
    const root: TreeNode = { name: '', type: 'dir', children: [] };
    for (const entry of entries) {
        const parts = entry.path.split('/');
        let cursor = root;
        for (let i = 0; i < parts.length; i++) {
            const isLast = i === parts.length - 1;
            const name = parts[i];
            let next = cursor.children.find((child) => child.name === name);
            if (!next) {
                next = {
                    name,
                    type: isLast ? entry.type : 'dir',
                    ...(isLast && entry.type === 'file' && entry.size !== undefined
                        ? { size: entry.size }
                        : {}),
                    children: [],
                };
                cursor.children.push(next);
            }
            cursor = next;
        }
    }
    const sortRec = (nodes: TreeNode[]): TreeNode[] => {
        nodes.sort((a, b) => {
            if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
            return a.name.localeCompare(b.name);
        });
        nodes.forEach((node) => sortRec(node.children));
        return nodes;
    };
    return sortRec(root.children);
}

function formatSize(bytes?: number): string {
    if (bytes === undefined) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function fileIcon(name: string) {
    const codeExt = /\.(py|ts|tsx|js|jsx|json|ya?ml|toml|sh|sql|md|txt|env|cfg|ini|css|html)$/i;
    return codeExt.test(name) ? (
        <FileCode size={14} className="text-btnHighlight shrink-0" />
    ) : (
        <FileText size={14} className="text-secondary shrink-0" />
    );
}

const TreeRow: FC<{ node: TreeNode; depth: number }> = ({ node, depth }) => {
    const [open, setOpen] = useState(depth < 1);
    if (node.type === 'dir') {
        return (
            <div>
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    className="flex items-center gap-1.5 text-sm text-zinc-700 hover:text-highlight w-full text-left py-0.5"
                    style={{ paddingLeft: depth * 14 }}
                >
                    {open ? (
                        <ChevronDown size={14} className="shrink-0" />
                    ) : (
                        <ChevronRight size={14} className="shrink-0" />
                    )}
                    {open ? (
                        <FolderOpen size={14} className="text-btnHighlight shrink-0" />
                    ) : (
                        <Folder size={14} className="text-btnHighlight shrink-0" />
                    )}
                    <span className="font-medium">{node.name}/</span>
                    <span className="text-xs text-secondary">
                        {node.children.length}
                    </span>
                </button>
                {open &&
                    node.children.map((child) => (
                        <TreeRow key={child.name + child.type} node={child} depth={depth + 1} />
                    ))}
            </div>
        );
    }
    return (
        <div
            className="flex items-center gap-1.5 text-sm text-zinc-700 py-0.5"
            style={{ paddingLeft: depth * 14 + 16 }}
        >
            {fileIcon(node.name)}
            <span className="truncate">{node.name}</span>
            <span className="text-xs text-secondary ml-auto shrink-0 pl-2">
                {formatSize(node.size)}
            </span>
        </div>
    );
};

const CodeTree: FC<{ repo: string }> = ({ repo }) => {
    const [state, setState] = useState<
        { status: 'loading' } | { status: 'error'; message: string } | { status: 'ok'; entries: TreeEntry[]; truncated: boolean; repo: string }
    >({ status: 'loading' });

    useEffect(() => {
        const params = new URLSearchParams({ repo });
        fetch(`/api/github-tree?${params}`)
            .then((response) => response.json())
            .then((data) => {
                if (data.ok) {
                    setState({
                        status: 'ok',
                        entries: data.entries,
                        truncated: data.truncated,
                        repo: data.repo,
                    });
                } else {
                    setState({ status: 'error', message: data.error || 'Failed to load.' });
                }
            })
            .catch(() => setState({ status: 'error', message: 'Network error.' }));
    }, [repo]);

    const tree = useMemo(
        () => (state.status === 'ok' ? buildTree(state.entries) : []),
        [state]
    );

    if (state.status === 'loading') {
        return <p className="text-sm text-secondary">Loading code structure…</p>;
    }
    if (state.status === 'error') {
        return <p className="text-sm text-red-400">{state.message}</p>;
    }
    return (
        <div>
            <p className="text-xs text-secondary mb-3">
                {state.repo} — {state.entries.length} entries
                {state.truncated ? ' (truncated — large repository)' : ''}
            </p>
            <div className="max-h-96 overflow-auto bg-body/60 rounded-lg p-3">
                {tree.map((node) => (
                    <TreeRow key={node.name + node.type} node={node} depth={0} />
                ))}
            </div>
            <p className="text-xs text-secondary mt-2">
                Structure from the GitHub API — cached for an hour.
            </p>
        </div>
    );
};

export default CodeTree;
