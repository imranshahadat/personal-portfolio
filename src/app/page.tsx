import Cover from '@/components/Cover';
import CardSection from '@/components/sections/CardSection';
import MoreProjects from '@/components/sections/MoreProjects';
import Hero from '@/components/sections/Hero';
import ProjectCardSection from '@/components/sections/ProjectCardSection';
import Experience from '@/components/sections/Experience';
import Education from '@/components/sections/Education';
import { getContent } from '@/lib/content';

export default async function Home() {
  const content = await getContent();
  return (
    <div>
      <Cover />
      <div id="projects" className="flex flex-col gap-10 lg:px-10 scroll-mt-24">
        <Hero />
        <Experience />
        <ProjectCardSection
          title={content.projects.title}
          data={content.projects.items}
        />
        <MoreProjects
          title={content.moreProjects.title}
          data={content.moreProjects.items}
        />
        {content.skillSections.map((section) => (
          <CardSection
            key={section.title}
            title={section.title}
            data={section.items}
          />
        ))}
        <Education />
      </div>
    </div>
  );
}
