import { FC, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { getIcon } from '@/lib/icons';

interface MoreProjectsCardsProps {
  title: string;
  icon: string;
  href?: string;
  techStack: string;
}

const MoreProjectsCards: FC<MoreProjectsCardsProps> = ({
  title,
  href,
  icon,
  techStack,
}) => {
  const Icon = getIcon(icon);
  return (
    <Link target="_blank" href={href || '/'}>
      <div className="flex items-center gap-1 text-primary rounded-lg">
        <Icon />
        <div className="flex flex-1 flex-col px-4 py-2">
          <div className="flex text-sm font-medium">{title}</div>
          <div className="flex text-info text-xs ">{techStack}</div>
        </div>
        <ChevronRight />
      </div>
    </Link>
  );
};

export default MoreProjectsCards;
