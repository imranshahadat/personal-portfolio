'use client';
import { Menu, User, X } from 'lucide-react';
import { FC } from 'react';
import SearchBar from './navbar/SearchBar';
import Button from './ui/Button';
import { useContact, useMenu } from './Provider';
import { PortfolioContent } from '@/lib/content';

interface NavbarProps {
    navbar: PortfolioContent['navbar'];
}

const Navbar: FC<NavbarProps> = ({ navbar }) => {
    const { setFormVisibility } = useContact();
    const { showMenu, showMenuVisibility } = useMenu();
    return (
        <nav className="flex sticky shadow-md top-0 z-20 bg-body p-5 text-info justify-between">
            <SearchBar placeholder={navbar.searchPlaceholder} />
            <div className="flex items-center gap-5">
                <Button onClick={setFormVisibility}>
                    {navbar.contactButton} <User size={18} />
                </Button>

                <button
                    onClick={() => showMenuVisibility(!showMenu)}
                    type="button"
                    aria-label="Open menu"
                    aria-expanded={showMenu}
                >
                    <Menu className="flex lg:hidden cursor-pointer hover:text-primary transition-colors" />
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
