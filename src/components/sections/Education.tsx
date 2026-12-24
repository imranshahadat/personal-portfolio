import { getContent } from '@/lib/content';
import { FC } from 'react';
import List from '../ui/List';
import { Award, GraduationCap } from 'lucide-react';

interface EducationProps {}

const Education: FC<EducationProps> = async () => {
  const {
    title,
    degreeTitle,
    school,
    certificationsTitle,
    certifications,
  } = (await getContent()).education;
  return (
    <section className="grid gap-5 p-5 mb-5 md:p-0">
      <div className="text-xl font-bold text-highlight">{title}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="grid bg-cardPrimary gap-4 p-6 shadow-lg rounded-lg">
          <List sizes="xs" className="gap-2">
            <GraduationCap size={18} />
            <span className="text-highlight font-bold">{degreeTitle}</span>
          </List>
          <div className="text-sm text-secondary">{school}</div>
        </div>
        <div className="grid bg-cardPrimary gap-4 p-6 shadow-lg rounded-lg">
          <List sizes="xs" className="gap-2">
            <Award size={18} />
            <span className="text-highlight font-bold">
              {certificationsTitle}
            </span>
          </List>
          <div className="grid gap-2 text-sm text-secondary">
            {certifications.map((cert) => (
              <span key={cert}>{cert}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Education;
