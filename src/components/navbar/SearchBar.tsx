'use client';
import { Search } from 'lucide-react';
import { FC, useState } from 'react';
import Input from '../ui/Input';
import { toast } from 'react-hot-toast';

interface SearchProps {
    placeholder: string;
}

// Type any word that appears on the page (a skill, project, company…) and
// press Enter — the page scrolls to the first match and highlights it.
const SearchBar: FC<SearchProps> = ({ placeholder }) => {
    const [query, setQuery] = useState('');

    const jumpToMatch = () => {
        const term = query.trim().toLowerCase();
        if (!term) return;

        const root = document.querySelector('main');
        if (!root) return;

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode(node) {
                    const text = node.nodeValue?.trim().toLowerCase() || '';
                    if (!text.includes(term)) return NodeFilter.FILTER_REJECT;
                    const element = node.parentElement;
                    if (!element || element.closest('nav')) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                },
            }
        );

        const target = walker.nextNode()?.parentElement;
        if (!target) {
            toast.error(`No match for "${query.trim()}"`);
            return;
        }

        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('search-hit');
        // restart the CSS animation even when the same element matches twice
        void target.offsetWidth;
        target.classList.add('search-hit');
        window.setTimeout(() => target.classList.remove('search-hit'), 2400);
    };

    return (
        <label className="flex items-center w-40 sm:w-72 md:w-96 min-w-0">
            <Search size={20} aria-hidden />
            <Input
                placeholder={placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        jumpToMatch();
                    }
                }}
                aria-label="Search portfolio"
            />
        </label>
    );
};

export default SearchBar;
