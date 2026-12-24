'use client';

import { FC, ReactNode, useEffect, useState } from 'react';
import { Download, LogOut, Save } from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
    FileField,
    ImageField,
    ObjectListField,
    SelectField,
    StringListField,
    TextField,
} from '@/components/admin/fields';

type Json = any;
// Immutable deep update: `update(['profile', 'name'], 'New name')`
function deepSet(obj: Json, path: (string | number)[], value: Json): Json {
    if (path.length === 0) return value;
    const [head, ...rest] = path;
    if (Array.isArray(obj)) {
        const copy = [...obj];
        copy[head as number] = deepSet(copy[head as number], rest, value);
        return copy;
    }
    return { ...obj, [head]: deepSet(obj?.[head], rest, value) };
}

const TABS = [
    'Profile & Site',
    'Hero & Stats',
    'Experience',
    'Projects',
    'Tech stack',
    'Skill cards',
    'Education & Sidebar',
] as const;

const ICON_HINT =
    'Lucide icon name: Home, Mail, Phone, Linkedin, Github, User, Flame, MapPin, HeartHandshake, Timer, BrainCircuit, ThumbsUp, Bot, Gauge, Boxes, Briefcase, Award, GraduationCap…';

const AdminPage: FC = () => {
    const [phase, setPhase] = useState<'checking' | 'login' | 'edit'>('checking');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [envHint, setEnvHint] = useState('');
    const [content, setContent] = useState<Json>(null);
    const [tab, setTab] = useState<string>(TABS[0]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetch('/api/auth')
            .then((res) => res.json())
            .then((data) => {
                if (data.authed) return loadContent();
                setEnvHint(
                    data.configured
                        ? ''
                        : 'ADMIN_PASSWORD is not set yet — add ADMIN_PASSWORD=your-password to a .env.local file in the project root and restart the dev server.'
                );
                setPhase('login');
            })
            .catch(() => setPhase('login'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadContent = () => {
        fetch('/api/content')
            .then(async (res) => {
                if (!res.ok) throw new Error('Could not load content');
                setContent(await res.json());
                setPhase('edit');
            })
            .catch((error) => {
                toast.error(error.message);
                setPhase('login');
            });
    };

    const login = async () => {
        setLoginError('');
        const response = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password }),
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && data.ok) {
            setPassword('');
            loadContent();
        } else {
            setLoginError(data.error || 'Login failed.');
        }
    };

    const logout = async () => {
        await fetch('/api/auth', { method: 'DELETE' });
        setContent(null);
        setPhase('login');
    };

    const update = (path: (string | number)[], value: Json) => {
        setContent((prev: Json) => deepSet(prev, path, value));
    };

    const save = async () => {
        setSaving(true);
        try {
            const response = await fetch('/api/content', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(content),
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok && data.ok) {
                toast.success('Saved — the dev server now serves the new content.');
            } else if (response.status === 400 && data.issues) {
                toast.error(
                    'Invalid content: ' +
                        data.issues
                            .map((issue: Json) => `${issue.path}: ${issue.message}`)
                            .join('; ')
                );
            } else if (response.status === 401) {
                setPhase('login');
                toast.error('Session expired — log in again.');
            } else {
                toast.error(data.error || 'Save failed.');
            }
        } finally {
            setSaving(false);
        }
    };

    const downloadJson = () => {
        const blob = new Blob([JSON.stringify(content, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'portfolio.json';
        link.click();
        URL.revokeObjectURL(url);
    };

    if (phase === 'checking') {
        return (
            <main className="min-h-screen bg-body text-info flex items-center justify-center">
                Loading…
            </main>
        );
    }

    if (phase === 'login') {
        return (
            <main className="min-h-screen bg-body text-info flex items-center justify-center p-5">
                <div className="w-full max-w-sm grid gap-4 bg-cardPrimary p-6 rounded-lg shadow-lg">
                    <h1 className="text-xl font-bold text-highlight">
                        Portfolio admin
                    </h1>
                    {envHint && (
                        <p className="text-xs text-secondary">{envHint}</p>
                    )}
                    <input
                        type="password"
                        className="w-full bg-body border border-white/20 rounded-md p-2 text-sm outline-none focus:border-btnHighlight"
                        placeholder="Admin password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) =>
                            e.key === 'Enter' && login()
                        }
                    />
                    {loginError && (
                        <p className="text-xs text-red-400">{loginError}</p>
                    )}
                    <button
                        onClick={login}
                        className="bg-btnHighlight text-highlight rounded-md p-2 text-sm font-bold"
                    >
                        Log in
                    </button>
                </div>
            </main>
        );
    }

    const f = (
        label: string,
        path: (string | number)[],
        options?: { textarea?: boolean; rows?: number; hint?: string }
    ): ReactNode => (
        <TextField
            label={label}
            value={path.reduce<Json>(
                (node, key) => node?.[key],
                content
            )}
            onChange={(value) => update(path, value)}
            textarea={options?.textarea}
            rows={options?.rows}
            hint={options?.hint}
        />
    );

    return (
        <main className="min-h-screen bg-body text-info p-5 pb-24">
            <div className="max-w-3xl mx-auto grid gap-5">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-bold text-highlight">
                        Portfolio admin
                    </h1>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={downloadJson}
                            className="flex items-center gap-2 bg-cardPrimary border border-white/20 rounded-md px-3 py-2 text-sm"
                        >
                            <Download size={15} /> Download JSON
                        </button>
                        <button
                            onClick={logout}
                            className="flex items-center gap-2 bg-cardPrimary border border-white/20 rounded-md px-3 py-2 text-sm"
                        >
                            <LogOut size={15} /> Log out
                        </button>
                        <button
                            onClick={save}
                            disabled={saving}
                            className="flex items-center gap-2 bg-btnHighlight text-highlight rounded-md px-4 py-2 text-sm font-bold disabled:opacity-50"
                        >
                            <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
                        </button>
                    </div>
                </header>

                <p className="text-xs text-secondary bg-cardPrimary border border-white/10 rounded-lg p-3">
                    Saving writes <code>src/data/portfolio.json</code> — on{' '}
                    <code>npm run dev</code> the site updates instantly. To
                    publish on your deployment, commit &amp; push that file
                    (and any new files in <code>public/uploads/</code>) to
                    GitHub.
                </p>

                <nav className="flex flex-wrap gap-2">
                    {TABS.map((name) => (
                        <button
                            key={name}
                            onClick={() => setTab(name)}
                            className={`rounded-md px-3 py-1.5 text-sm border ${
                                tab === name
                                    ? 'bg-btnHighlight text-highlight border-transparent font-bold'
                                    : 'bg-cardPrimary border-white/20 text-info'
                            }`}
                        >
                            {name}
                        </button>
                    ))}
                </nav>

                {content && (
                    <div className="grid gap-6 bg-cardPrimary border border-white/10 rounded-lg p-5">
                        {tab === 'Profile & Site' && (
                            <>
                                <h2 className="font-bold text-highlight">
                                    Site metadata (browser tab &amp; SEO)
                                </h2>
                                {f('Page title', ['metadata', 'title'])}
                                {f('Description', ['metadata', 'description'], {
                                    textarea: true,
                                })}
                                <h2 className="font-bold text-highlight">
                                    Profile &amp; contact
                                </h2>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {f('Name', ['profile', 'name'])}
                                    {f('Email', ['profile', 'email'])}
                                    {f('Phone', ['profile', 'phone'])}
                                    {f('Phone link (tel:)', ['profile', 'phoneHref'])}
                                    {f('Location', ['profile', 'location'])}
                                    {f('Availability', ['profile', 'availability'])}
                                    {f('LinkedIn URL', ['profile', 'linkedin'])}
                                    {f('GitHub URL', ['profile', 'github'])}
                                </div>
                                <h2 className="font-bold text-highlight">
                                    Picture, cover &amp; CV
                                </h2>
                                <ImageField
                                    label="Profile picture"
                                    kind="avatar"
                                    value={content.profile.avatar}
                                    onChange={(value) =>
                                        update(['profile', 'avatar'], value)
                                    }
                                />
                                <ImageField
                                    label="Cover background"
                                    kind="cover"
                                    value={content.profile.coverImage}
                                    onChange={(value) =>
                                        update(['profile', 'coverImage'], value)
                                    }
                                />
                                <ImageField
                                    label="CV file (PDF)"
                                    kind="cv"
                                    value={content.profile.cvFile}
                                    onChange={(value) =>
                                        update(['profile', 'cvFile'], value)
                                    }
                                />
                                {f('CV button label', ['profile', 'cvLabel'])}
                                <h2 className="font-bold text-highlight">
                                    Top bar &amp; contact form
                                </h2>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {f('Search placeholder', ['navbar', 'searchPlaceholder'])}
                                    {f('Contact button label', ['navbar', 'contactButton'])}
                                    {f('Contact form recipient email', ['contactForm', 'recipient'])}
                                    {f('Contact form subject', ['contactForm', 'subject'])}
                                </div>
                            </>
                        )}

                        {tab === 'Hero & Stats' && (
                            <>
                                {f('YouTube video ID', ['hero', 'videoId'], {
                                    hint: 'Only the ID, e.g. sW9npZVpiMI (from the YouTube link).',
                                })}
                                {f('Video title', ['hero', 'videoTitle'])}
                                {f('Heading', ['hero', 'heading'])}
                                {f('Intro paragraph', ['hero', 'intro'], {
                                    textarea: true,
                                    rows: 6,
                                })}
                                <ObjectListField
                                    label="Badges under the heading"
                                    items={content.hero.badges}
                                    blank={{ icon: 'ThumbsUp', label: 'New badge' }}
                                    onChange={(items) => update(['hero', 'badges'], items)}
                                    render={(item, onChange) => (
                                        <div className="grid sm:grid-cols-2 gap-3">
                                            <TextField
                                                label="Icon"
                                                value={item.icon}
                                                onChange={(value) => onChange({ ...item, icon: value })}
                                                hint={ICON_HINT}
                                            />
                                            <TextField
                                                label="Label"
                                                value={item.label}
                                                onChange={(value) => onChange({ ...item, label: value })}
                                            />
                                        </div>
                                    )}
                                />
                                <ObjectListField
                                    label="Right-hand stats column"
                                    items={content.stats}
                                    blank={{ icon: 'User', strong: 'Bold part', text: 'rest' }}
                                    onChange={(items) => update(['stats'], items)}
                                    render={(item, onChange) => (
                                        <div className="grid sm:grid-cols-3 gap-3">
                                            <TextField
                                                label="Icon"
                                                value={item.icon}
                                                onChange={(value) => onChange({ ...item, icon: value })}
                                                hint={ICON_HINT}
                                            />
                                            <TextField
                                                label="Bold part"
                                                value={item.strong}
                                                onChange={(value) => onChange({ ...item, strong: value })}
                                            />
                                            <TextField
                                                label="Rest"
                                                value={item.text}
                                                onChange={(value) => onChange({ ...item, text: value })}
                                            />
                                        </div>
                                    )}
                                />
                            </>
                        )}

                        {tab === 'Experience' && (
                            <>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {f('Section title', ['experience', 'title'])}
                                    {f('Role', ['experience', 'role'])}
                                    {f('Company', ['experience', 'company'])}
                                    {f('Period', ['experience', 'period'])}
                                    {f('Location', ['experience', 'location'])}
                                </div>
                                <StringListField
                                    label="Highlight bullets"
                                    items={content.experience.highlights}
                                    textarea
                                    addLabel="Add highlight"
                                    onChange={(items) =>
                                        update(['experience', 'highlights'], items)
                                    }
                                />
                                <StringListField
                                    label="Tech stack chips"
                                    items={content.experience.stack}
                                    addLabel="Add technology"
                                    onChange={(items) =>
                                        update(['experience', 'stack'], items)
                                    }
                                />
                            </>
                        )}

                        {tab === 'Projects' && (
                            <>
                                {f('Section title', ['projects', 'title'])}
                                <ObjectListField
                                    label="Project cards"
                                    items={content.projects.items}
                                    blank={{ title: 'New project', techStack: '', imageUrl: '', href: '' }}
                                    onChange={(items) => update(['projects', 'items'], items)}
                                    addLabel="Add project"
                                    render={(item, onChange) => (
                                        <div className="grid gap-3">
                                            <TextField
                                                label="Title"
                                                value={item.title}
                                                onChange={(value) => onChange({ ...item, title: value })}
                                            />
                                            <TextField
                                                label="Tech stack"
                                                value={item.techStack}
                                                onChange={(value) => onChange({ ...item, techStack: value })}
                                            />
                                            <ImageField
                                                label="Cover image"
                                                kind="project"
                                                value={item.imageUrl || ''}
                                                onChange={(value) => onChange({ ...item, imageUrl: value })}
                                            />
                                            <TextField
                                                label="Link (GitHub repo)"
                                                value={item.href || ''}
                                                onChange={(value) => onChange({ ...item, href: value })}
                                            />
                                            <TextField
                                                label="Detail page slug (optional)"
                                                value={item.slug || ''}
                                                onChange={(value) =>
                                                    onChange({
                                                        ...item,
                                                        slug: value.replace(/[^a-z0-9-]/g, '') || undefined,
                                                    })
                                                }
                                                hint="URL of the project detail page: /projects/<slug>. Derived from the title when empty."
                                            />
                                            <TextField
                                                label="Overview (detail page)"
                                                textarea
                                                rows={4}
                                                value={item.overview || ''}
                                                onChange={(value) => onChange({ ...item, overview: value })}
                                            />
                                            <StringListField
                                                label="Functional requirements (detail page)"
                                                textarea
                                                items={item.requirements?.functional || []}
                                                addLabel="Add functional requirement"
                                                onChange={(items) =>
                                                    onChange({ ...item, requirements: { ...(item.requirements || {}), functional: items } })
                                                }
                                            />
                                            <StringListField
                                                label="Non-functional requirements (detail page)"
                                                textarea
                                                items={item.requirements?.nonFunctional || []}
                                                addLabel="Add non-functional requirement"
                                                onChange={(items) =>
                                                    onChange({ ...item, requirements: { ...(item.requirements || {}), nonFunctional: items } })
                                                }
                                            />
                                            <ObjectListField
                                                label="Documents & diagrams (detail page)"
                                                items={item.documents || []}
                                                blank={{ label: 'New document', kind: 'pdf', path: '' }}
                                                addLabel="Add document"
                                                onChange={(docs) => onChange({ ...item, documents: docs })}
                                                render={(doc, onDocChange) => (
                                                    <div className="grid gap-3">
                                                        <TextField
                                                            label="Label"
                                                            value={doc.label}
                                                            onChange={(value) => onDocChange({ ...doc, label: value })}
                                                        />
                                                        <SelectField
                                                            label="Kind"
                                                            value={doc.kind || 'pdf'}
                                                            options={[
                                                                { value: 'pdf', label: 'PDF document' },
                                                                { value: 'image', label: 'Image' },
                                                                { value: 'diagram', label: 'Diagram (image/svg)' },
                                                                { value: 'text', label: 'Text / Markdown' },
                                                            ]}
                                                            onChange={(value) => onDocChange({ ...doc, kind: value })}
                                                        />
                                                        <FileField
                                                            label="File"
                                                            kind={doc.kind === 'pdf' ? 'doc' : 'diagram'}
                                                            accept={
                                                                doc.kind === 'pdf'
                                                                    ? 'application/pdf,.md,.txt'
                                                                    : 'image/png,image/jpeg,image/webp,image/svg+xml'
                                                            }
                                                            value={doc.path || ''}
                                                            onChange={(value) => onDocChange({ ...doc, path: value })}
                                                            hint="Upload a PDF, Markdown file or diagram image; or paste a site path."
                                                        />
                                                        <TextField
                                                            label="Description (optional)"
                                                            value={doc.description || ''}
                                                            onChange={(value) =>
                                                                onDocChange({
                                                                    ...doc,
                                                                    description: value || undefined,
                                                                })
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            />
                                            <TextField
                                                label="Code repo for the structure tree (optional)"
                                                value={item.codeRepo || ''}
                                                onChange={(value) =>
                                                    onChange({ ...item, codeRepo: value || undefined })
                                                }
                                                hint="github.com/owner/repo — used by the Code structure tab. Falls back to the link above."
                                            />
                                        </div>
                                    )}
                                />
                                {f('"More projects" section title', ['moreProjects', 'title'])}
                                <ObjectListField
                                    label="More projects list"
                                    items={content.moreProjects.items}
                                    blank={{ title: 'New project', techStack: '', icon: 'Boxes', href: '' }}
                                    onChange={(items) => update(['moreProjects', 'items'], items)}
                                    addLabel="Add project"
                                    render={(item, onChange) => (
                                        <div className="grid sm:grid-cols-2 gap-3">
                                            <TextField
                                                label="Title"
                                                value={item.title}
                                                onChange={(value) => onChange({ ...item, title: value })}
                                            />
                                            <TextField
                                                label="Icon"
                                                value={item.icon || ''}
                                                onChange={(value) => onChange({ ...item, icon: value })}
                                                hint={ICON_HINT}
                                            />
                                            <TextField
                                                label="Tech stack"
                                                value={item.techStack}
                                                onChange={(value) => onChange({ ...item, techStack: value })}
                                            />
                                            <TextField
                                                label="Link"
                                                value={item.href || ''}
                                                onChange={(value) => onChange({ ...item, href: value })}
                                            />
                                        </div>
                                    )}
                                />
                            </>
                        )}

                        {tab === 'Tech stack' && (
                            <>
                                {f('Section title', ['techStack', 'title'])}
                                <ObjectListField
                                    label="Skill categories (What I know)"
                                    items={content.techStack.categories}
                                    blank={{ title: 'New category', color: '#4f91f2', tech: [] }}
                                    onChange={(items) => update(['techStack', 'categories'], items)}
                                    addLabel="Add category"
                                    render={(item, onChange) => (
                                        <div className="grid gap-3">
                                            <div className="grid sm:grid-cols-2 gap-3">
                                                <TextField
                                                    label="Title"
                                                    value={item.title}
                                                    onChange={(value) => onChange({ ...item, title: value })}
                                                />
                                                <TextField
                                                    label="Accent color (hex)"
                                                    value={item.color}
                                                    onChange={(value) => onChange({ ...item, color: value })}
                                                />
                                            </div>
                                            <StringListField
                                                label="Technologies"
                                                items={item.tech}
                                                addLabel="Add technology"
                                                onChange={(tech) => onChange({ ...item, tech })}
                                            />
                                        </div>
                                    )}
                                />
                            </>
                        )}

                        {tab === 'Skill cards' && (
                            <ObjectListField
                                label="Skill card sections"
                                items={content.skillSections}
                                blank={{ title: 'New section', items: [] }}
                                onChange={(items) => update(['skillSections'], items)}
                                addLabel="Add section"
                                render={(section, onChange) => (
                                    <div className="grid gap-3">
                                        <TextField
                                            label="Section title"
                                            value={section.title}
                                            onChange={(value) => onChange({ ...section, title: value })}
                                        />
                                        <ObjectListField
                                            label="Skill cards"
                                            items={section.items}
                                            blank={{
                                                title: 'New skill',
                                                src: '',
                                                exp: '',
                                                href: '',
                                            }}
                                            addLabel="Add skill"
                                            onChange={(items) => onChange({ ...section, items })}
                                            render={(item, onChangeItem) => (
                                                <div className="grid gap-3">
                                                    <div className="grid sm:grid-cols-2 gap-3">
                                                        <TextField
                                                            label="Title"
                                                            value={item.title}
                                                            onChange={(value) => onChangeItem({ ...item, title: value })}
                                                        />
                                                        <TextField
                                                            label="Icon image path"
                                                            value={item.src}
                                                            onChange={(value) => onChangeItem({ ...item, src: value })}
                                                            hint="e.g. /tech/llm/python.png or an /uploads/… path"
                                                        />
                                                        <TextField
                                                            label="Experience note"
                                                            value={item.exp}
                                                            onChange={(value) => onChangeItem({ ...item, exp: value })}
                                                        />
                                                        <TextField
                                                            label="Link"
                                                            value={item.href || ''}
                                                            onChange={(value) => onChangeItem({ ...item, href: value })}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        />
                                    </div>
                                )}
                            />
                        )}

                        {tab === 'Education & Sidebar' && (
                            <>
                                <h2 className="font-bold text-highlight">Education &amp; certifications</h2>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {f('Section title', ['education', 'title'])}
                                    {f('Degree title', ['education', 'degreeTitle'])}
                                    {f('School line', ['education', 'school'])}
                                    {f('Certifications card title', ['education', 'certificationsTitle'])}
                                </div>
                                <StringListField
                                    label="Certifications"
                                    items={content.education.certifications}
                                    addLabel="Add certification"
                                    onChange={(items) =>
                                        update(['education', 'certifications'], items)
                                    }
                                />
                                <h2 className="font-bold text-highlight">Sidebar menu</h2>
                                <ObjectListField
                                    label="Navigation links"
                                    items={content.sidebar.nav}
                                    blank={{ label: 'New link', href: '/', icon: 'Home' }}
                                    onChange={(items) => update(['sidebar', 'nav'], items)}
                                    render={(item, onChange) => (
                                        <div className="grid sm:grid-cols-3 gap-3">
                                            <TextField
                                                label="Label"
                                                value={item.label}
                                                onChange={(value) => onChange({ ...item, label: value })}
                                            />
                                            <TextField
                                                label="Link"
                                                value={item.href}
                                                onChange={(value) => onChange({ ...item, href: value })}
                                            />
                                            <TextField
                                                label="Icon"
                                                value={item.icon}
                                                onChange={(value) => onChange({ ...item, icon: value })}
                                                hint={ICON_HINT}
                                            />
                                        </div>
                                    )}
                                />
                                {f('Contact block title', ['sidebar', 'contactTitle'])}
                                <ObjectListField
                                    label="Contact & social links"
                                    items={content.sidebar.contactLinks}
                                    blank={{ label: 'New link', href: '', icon: 'Mail', color: '#f0f0f0' }}
                                    onChange={(items) => update(['sidebar', 'contactLinks'], items)}
                                    render={(item, onChange) => (
                                        <div className="grid sm:grid-cols-2 gap-3">
                                            <TextField
                                                label="Label"
                                                value={item.label}
                                                onChange={(value) => onChange({ ...item, label: value })}
                                            />
                                            <TextField
                                                label="Link (mailto:, tel:, https://…)"
                                                value={item.href}
                                                onChange={(value) => onChange({ ...item, href: value })}
                                            />
                                            <TextField
                                                label="Icon"
                                                value={item.icon}
                                                onChange={(value) => onChange({ ...item, icon: value })}
                                                hint={ICON_HINT}
                                            />
                                            <TextField
                                                label="Icon color (hex)"
                                                value={item.color || ''}
                                                onChange={(value) => onChange({ ...item, color: value })}
                                            />
                                        </div>
                                    )}
                                />
                                {f('Sidebar note', ['sidebar', 'note'], { textarea: true, rows: 2 })}
                            </>
                        )}
                    </div>
                )}
            </div>
        </main>
    );
};

export default AdminPage;
