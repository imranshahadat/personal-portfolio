import { FC } from 'react';
import { MoreProjectItem } from '@/lib/content';
import MoreProjectsCards from '../ui/MoreProjectCards';
import TechStack from '../TechStack';

interface MoreProjectsProps {
  title: string;
  data: MoreProjectItem[];
}

const MoreProjects: FC<MoreProjectsProps> = ({ title, data }) => {
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-5 mt-5 md:p-0">
      <TechStack />
      <div className="grid bg-cardPrimary gap-6 p-6 shadow-lg">
        <div className="text-xl font-medium mt-2 text-zinc-200">{title}</div>
        <div className="grid grid-cols-1 gap-4 rounded-lg">
          {data.map((card, i) => (
            <MoreProjectsCards
              href={card.href}
              key={i}
              title={card.title}
              icon={card.icon || ''}
              techStack={card.techStack}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default MoreProjects;
