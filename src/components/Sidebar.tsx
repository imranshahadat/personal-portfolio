'use client';
import { FC } from 'react';
import Logo from './sidebar/Logo';
import Menu from './sidebar/Menu';
import { useMenu } from './Provider';
import { PortfolioContent } from '@/lib/content';

interface SideBarProps {
    sidebar: PortfolioContent['sidebar'];
}

const SideBar: FC<SideBarProps> = ({ sidebar }) => {
    const { showMenu } = useMenu();
    return (
        <aside
            className={`${
                showMenu ? 'flex' : 'hidden'
            } lg:flex h-screen fixed w-screen sm:w-[300px] z-30`}
        >
            {/* Sidebar Container */}

            <div className="toggle flex flex-col lg:m-5 w-full">
                <Logo />
                <Menu sidebar={sidebar} />
            </div>
        </aside>
    );
};

export default SideBar;
