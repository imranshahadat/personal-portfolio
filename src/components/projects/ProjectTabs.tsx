'use client';

import { FC, useState } from 'react';
import Link from 'next/link';
import { Download, FileText, LayoutList, Network, Braces } from 'lucide-react';
import CodeTree from './CodeTree';

interface DocumentItem {
    label: string;
    kind: 'pdf' | 'image' | 'diagram' | 'text';
    path: string;
    description?: string;
}

interface ProjectTabsProps {
    overview?: string;
    requirements?: { functional: string[]; nonFunctional: string[] };
    documents: DocumentItem[];
    repo: string | null;
}

type TabId = 'overview' | 'requirements' | 'docs' | 'code';

const TABS: { id: TabId; label: string; icon: FC<{ size?: number | string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutList },
    { id: 'requirements', label: 'Requirements', icon: FileText },
    { id: 'docs', label: 'Docs & Diagrams', icon: Network },
    { id: 'code', label: 'Code structure', icon: Braces },
];

const EmptyNote: FC<{ children: React.ReactNode }> = ({ children }) => (
    <p className="text-sm text-secondary bg-body/60 rounded-lg p-4">{children}</p>
);

const ProjectTabs: FC<ProjectTabsProps> = ({
    overview,
    requirements,
    documents,
    repo,
}) => {
    const [tab, setTab] = useState<TabId>('overview');
    const hasRequirements =
        requirements && (requirements.functional.length > 0 || requirements.nonFunctional.length > 0);

    return (
        <div className="grid gap-4">
            <div className="flex flex-wrap gap-2">
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        onClick={() => setTab(id)}
                        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm border transition-colors ${
                            tab === id
                                ? 'bg-cardPrimary border-btnHighlight text-zinc-100'
                                : 'bg-body border-white/10 text-secondary hover:text-zinc-100'
                        }`}
                    >
                        <Icon size={14} />
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'overview' && (
                <div className="bg-white text-zinc-800 rounded-lg p-5">
                    {overview ? (
                        <p className="whitespace-pre-line leading-relaxed">{overview}</p>
                    ) : (
                        <EmptyNote>
                            No overview yet — add one via the /admin editor or the
                            update_portfolio MCP tool (field: `overview`).
                        </EmptyNote>
                    )}
                </div>
            )}

            {tab === 'requirements' && (
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-white text-zinc-800 rounded-lg p-5">
                        <h3 className="font-bold mb-3">Functional requirements</h3>
                        {hasRequirements && requirements.functional.length > 0 ? (
                            <ul className="list-disc pl-5 grid gap-2 text-sm">
                                {requirements.functional.map((item, i) => (
                                    <li key={i}>{item}</li>
                                ))}
                            </ul>
                        ) : (
                            <EmptyNote>
                                Not documented yet (field: `requirements.functional`).
                            </EmptyNote>
                        )}
                    </div>
                    <div className="bg-white text-zinc-800 rounded-lg p-5">
                        <h3 className="font-bold mb-3">Non-functional requirements</h3>
                        {hasRequirements && requirements.nonFunctional.length > 0 ? (
                            <ul className="list-disc pl-5 grid gap-2 text-sm">
                                {requirements.nonFunctional.map((item, i) => (
                                    <li key={i}>{item}</li>
                                ))}
                            </ul>
                        ) : (
                            <EmptyNote>
                                Not documented yet (field: `requirements.nonFunctional`).
                            </EmptyNote>
                        )}
                    </div>
                </div>
            )}

            {tab === 'docs' && (
                <div className="grid gap-4">
                    {documents.length === 0 && (
                        <EmptyNote>
                            No documents uploaded yet. Upload PDFs/diagrams in /admin
                            (Projects → Documents) or with the upload_media MCP tool
                            (kinds: `doc`, `diagram`), then attach them to the project.
                        </EmptyNote>
                    )}
                    {documents.map((doc) => (
                        <div key={doc.path} className="bg-white text-zinc-800 rounded-lg p-5">
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div>
                                    <h3 className="font-bold">{doc.label}</h3>
                                    {doc.description && (
                                        <p className="text-sm text-secondary">{doc.description}</p>
                                    )}
                                </div>
                                <Link
                                    href={doc.path}
                                    target="_blank"
                                    className="flex items-center gap-1.5 text-sm text-btnHighlight shrink-0 hover:text-highlight"
                                >
                                    <Download size={14} /> Open
                                </Link>
                            </div>
                            {doc.kind === 'pdf' ? (
                                <iframe
                                    src={doc.path}
                                    title={doc.label}
                                    className="w-full h-[520px] rounded-md border border-zinc-200"
                                />
                            ) : doc.kind === 'text' ? (
                                <p className="text-sm text-secondary">
                                    Text document — open it with the button above.
                                </p>
                            ) : (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                    src={doc.path}
                                    alt={doc.label}
                                    className="w-full h-auto rounded-md border border-zinc-200"
                                />
                            )}
                        </div>
                    ))}
                </div>
            )}

            {tab === 'code' && (
                <div className="bg-white text-zinc-800 rounded-lg p-5">
                    {repo ? (
                        <CodeTree repo={repo} />
                    ) : (
                        <EmptyNote>
                            No GitHub repo linked yet — set the project&apos;s link (or
                            `codeRepo`) in /admin or via update_portfolio.
                        </EmptyNote>
                    )}
                </div>
            )}
        </div>
    );
};

export default ProjectTabs;
