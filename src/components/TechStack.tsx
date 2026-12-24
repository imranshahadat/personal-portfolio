import { getContent } from '@/lib/content';
import { FC } from 'react';
import TechCard from './Card/TechCard';

interface TechStackProps {}

const TechStack: FC<TechStackProps> = async () => {
  const { title, categories } = (await getContent()).techStack;
  return (
    <div className="col-span-1 p-6 md:col-span-2 lg:col-span-3">
      <div className="text-xl font-medium mt-2 text-zinc-200 mb-5">
        {title}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {categories.map((category) => (
          <TechCard
            key={category.title}
            title={category.title}
            classaName={`bg-[${category.color}]`}
            tech={category.tech}
          />
        ))}
      </div>
    </div>
  );
};

export default TechStack;
