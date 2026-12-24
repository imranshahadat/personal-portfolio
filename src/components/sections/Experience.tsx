import { getContent } from '@/lib/content';
import { FC } from 'react';
import List from '../ui/List';
import {
  Briefcase,
  Building2,
  CalendarDays,
  ChevronRight,
  MapPin,
} from 'lucide-react';

interface ExperienceProps {}

const Experience: FC<ExperienceProps> = async () => {
  const { title, role, company, period, location, highlights, stack } =
    (await getContent()).experience;
  return (
    <section id="experience" className="grid gap-5 p-5 mt-5 md:p-0 scroll-mt-24">
      <div className="text-xl font-bold text-highlight">{title}</div>
      <div className="grid bg-cardPrimary gap-6 p-6 shadow-lg rounded-lg">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <List sizes="xs" className="gap-2">
              <Briefcase size={16} />
              <span className="text-highlight font-bold text-lg">{role}</span>
            </List>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-secondary">
            <List sizes="xs" className="gap-2">
              <Building2 size={16} /> {company}
            </List>
            <List sizes="xs" className="gap-2">
              <CalendarDays size={16} /> {period}
            </List>
            <List sizes="xs" className="gap-2">
              <MapPin size={16} /> {location}
            </List>
          </div>
        </div>
        <ul className="grid gap-3 text-sm text-info">
          {highlights.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <ChevronRight
                size={16}
                className="mt-1 shrink-0 text-btnHighlight"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {stack.map((tech) => (
            <List
              key={tech}
              variant="info"
              sizes="xs"
              className="rounded-md bg-body p-2 border border-white/30"
            >
              {tech}
            </List>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Experience;
