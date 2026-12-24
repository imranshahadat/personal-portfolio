'use client';

import { FC, ReactNode, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Upload, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

const inputClass =
    'w-full bg-body border border-white/20 rounded-md p-2 text-sm text-info outline-none focus:border-btnHighlight';

export const TextField: FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    textarea?: boolean;
    rows?: number;
    hint?: string;
}> = ({ label, value, onChange, textarea, rows = 3, hint }) => (
    <label className="grid gap-1">
        <span className="text-xs text-secondary">{label}</span>
        {textarea ? (
            <textarea
                className={inputClass}
                rows={rows}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        ) : (
            <input
                className={inputClass}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        )}
        {hint && <span className="text-xs text-secondary/70">{hint}</span>}
    </label>
);

export const NumberField: FC<{
    label: string;
    value: number;
    onChange: (value: number) => void;
}> = ({ label, value, onChange }) => (
    <label className="grid gap-1">
        <span className="text-xs text-secondary">{label}</span>
        <input
            type="number"
            min={0}
            className={inputClass}
            value={value}
            onChange={(e) => onChange(Number(e.target.value) || 0)}
        />
    </label>
);

export const SelectField: FC<{
    label: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
}> = ({ label, value, options, onChange }) => (
    <label className="grid gap-1">
        <span className="text-xs text-secondary">{label}</span>
        <select
            className={inputClass}
            value={value}
            onChange={(e) => onChange(e.target.value)}
        >
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    </label>
);

async function uploadFile(file: File, kind: string): Promise<string> {
    const body = new FormData();
    body.append('file', file);
    body.append('kind', kind);
    const response = await fetch('/api/upload', { method: 'POST', body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Upload failed');
    }
    return data.path;
}

/** Upload + path input without a preview — for PDFs, docs, diagrams. */
export const FileField: FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    kind?: string;
    accept?: string;
    hint?: string;
}> = ({ label, value, onChange, kind = 'doc', accept, hint }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);

    const handleFile = async (file: File | undefined) => {
        if (!file) return;
        setBusy(true);
        try {
            onChange(await uploadFile(file, kind));
            toast.success('Uploaded');
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="grid gap-1">
            <span className="text-xs text-secondary">{label}</span>
            <div className="flex items-center gap-3">
                <div className="flex-1 grid gap-1">
                    <input
                        className={inputClass}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="/uploads/... or /images/..."
                    />
                    <input
                        ref={inputRef}
                        type="file"
                        hidden
                        accept={accept}
                        onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => inputRef.current?.click()}
                        className="flex items-center gap-2 text-xs text-info bg-cardPrimary border border-white/20 rounded-md px-3 py-1.5 w-max hover:text-highlight"
                    >
                        <Upload size={14} />
                        {busy ? 'Uploading…' : 'Upload file'}
                    </button>
                    {hint && <span className="text-xs text-secondary/70">{hint}</span>}
                </div>
            </div>
        </div>
    );
};

export const ImageField: FC<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    kind?: string;
}> = ({ label, value, onChange, kind = 'image' }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);

    const handleFile = async (file: File | undefined) => {
        if (!file) return;
        setBusy(true);
        try {
            onChange(await uploadFile(file, kind));
            toast.success('Uploaded');
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="grid gap-1">
            <span className="text-xs text-secondary">{label}</span>
            <div className="flex items-center gap-3">
                {kind !== 'cv' && value && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                        src={value}
                        alt={label}
                        className="w-14 h-14 rounded-md object-cover border border-white/20"
                    />
                )}
                <div className="flex-1 grid gap-1">
                    <input
                        className={inputClass}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="/uploads/... or /images/..."
                    />
                    <input
                        ref={inputRef}
                        type="file"
                        hidden
                        accept={kind === 'cv' ? 'application/pdf' : 'image/png,image/jpeg,image/webp'}
                        onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => inputRef.current?.click()}
                        className="flex items-center gap-2 text-xs text-info bg-cardPrimary border border-white/20 rounded-md px-3 py-1.5 w-max hover:text-highlight"
                    >
                        <Upload size={14} />
                        {busy ? 'Uploading…' : 'Upload file'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export const StringListField: FC<{
    label: string;
    items: string[];
    onChange: (items: string[]) => void;
    addLabel?: string;
    textarea?: boolean;
}> = ({ label, items, onChange, addLabel = 'Add item', textarea }) => (
    <div className="grid gap-1">
        <span className="text-xs text-secondary">{label}</span>
        <div className="grid gap-2">
            {items.map((item, i) => (
                <div key={i} className="flex gap-2">
                    {textarea ? (
                        <textarea
                            className={inputClass}
                            rows={2}
                            value={item}
                            onChange={(e) => {
                                const copy = [...items];
                                copy[i] = e.target.value;
                                onChange(copy);
                            }}
                        />
                    ) : (
                        <input
                            className={inputClass}
                            value={item}
                            onChange={(e) => {
                                const copy = [...items];
                                copy[i] = e.target.value;
                                onChange(copy);
                            }}
                        />
                    )}
                    <button
                        type="button"
                        aria-label="Remove"
                        onClick={() => onChange(items.filter((_, j) => j !== i))}
                        className="text-secondary hover:text-red-400"
                    >
                        <X size={16} />
                    </button>
                </div>
            ))}
            <button
                type="button"
                onClick={() => onChange([...items, ''])}
                className="flex items-center gap-1 text-xs text-btnHighlight w-max"
            >
                <Plus size={14} /> {addLabel}
            </button>
        </div>
    </div>
);

// Generic editor for arrays of objects (projects, skills, stats, nav links…).
// `render` draws the per-item fields; nested arrays work via recursion.
// Items are loosely typed here; the API validates the saved JSON with zod.
export const ObjectListField: FC<{
    label: string;
    items: any[];
    onChange: (items: any[]) => void;
    blank: any;
    render: (value: any, onChange: (value: any) => void) => ReactNode;
    addLabel?: string;
}> = ({ label, items, onChange, blank, render, addLabel = 'Add item' }) => (
    <div className="grid gap-2">
        <span className="text-xs text-secondary">{label}</span>
        {items.map((item, i) => (
            <div
                key={i}
                className="grid gap-2 bg-body/50 border border-white/10 rounded-lg p-3"
            >
                <div className="flex justify-between items-center">
                    <span className="text-xs text-secondary/70">
                        #{i + 1}
                    </span>
                    <div className="flex gap-2 text-secondary">
                        <button
                            type="button"
                            aria-label="Move up"
                            disabled={i === 0}
                            onClick={() => {
                                const copy = [...items];
                                [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                                onChange(copy);
                            }}
                            className="disabled:opacity-30 hover:text-highlight"
                        >
                            <ArrowUp size={14} />
                        </button>
                        <button
                            type="button"
                            aria-label="Move down"
                            disabled={i === items.length - 1}
                            onClick={() => {
                                const copy = [...items];
                                [copy[i + 1], copy[i]] = [copy[i], copy[i + 1]];
                                onChange(copy);
                            }}
                            className="disabled:opacity-30 hover:text-highlight"
                        >
                            <ArrowDown size={14} />
                        </button>
                        <button
                            type="button"
                            aria-label="Remove"
                            onClick={() => onChange(items.filter((_, j) => j !== i))}
                            className="hover:text-red-400"
                        >
                            <X size={14} />
                        </button>
                    </div>
                </div>
                {render(item, (value) => {
                    const copy = [...items];
                    copy[i] = value;
                    onChange(copy);
                })}
            </div>
        ))}
        <button
            type="button"
            onClick={() => onChange([...items, { ...blank }])}
            className="flex items-center gap-1 text-xs text-btnHighlight w-max"
        >
            <Plus size={14} /> {addLabel}
        </button>
    </div>
);
