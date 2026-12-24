import { PortfolioContent } from '@/lib/content';
import { getIcon } from '@/lib/icons';
import { FC } from 'react';
import { X } from 'lucide-react';
import List from '../ui/List';
import { useMenu } from '../Provider';

interface MenuProps {
  sidebar: PortfolioContent['sidebar'];
}

const Menu: FC<MenuProps> = ({ sidebar }) => {
  const { showMenuVisibility } = useMenu();
  const { nav, contactTitle, contactLinks, note } = sidebar;
  return (
    <div
      className="flex relative flex-col h-full p-5 bg-cardPrimary text-primary rounded-lg w-full overflow-y-auto pb-20 md:pb-5"
      onClick={() => showMenuVisibility(false)}
    >
      <div className="block lg:hidden p-5 z-10 text-primary absolute right-0 top-0 cursor-pointer text-2xl">
        <X className={`text-primary`} aria-label="Close menu" />
      </div>
      {nav.map((item) => {
        const Icon = getIcon(item.icon);
        return (
          <List key={item.label + item.href} link={item.href} effect="slideUp">
            <Icon /> {item.label}
          </List>
        );
      })}
      {/* List 2 */}
      <div className="mt-5">{contactTitle}</div>
      {contactLinks.map((item) => {
        const Icon = getIcon(item.icon);
        return (
          <List
            key={item.label + item.href}
            target="_blank"
            link={item.href}
            effect="slideUp"
          >
            <Icon color={item.color} /> {item.label}
          </List>
        );
      })}
      <div className="mt-5 text-xs text-secondary">{note}</div>
    </div>
  );
};

export default Menu;
