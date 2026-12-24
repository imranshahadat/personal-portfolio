import { FC } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import ProjectTabs from '@/components/projects/ProjectTabs';
import { getContent } from '@/lib/content';
import { githubRepoSlug, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface Params {
    params: Promise<{ slug: string }>;
}

async function findProject(slug: string) {
    const content = await getContent();
    return (
        content.projects.items.find(
            (item) =>
                item.slug === slug ||
                (item.slug === undefined && slugify(item.title) === slug)
        ) ?? null
    );
}

export async function generateMetadata({ params }: Params) {
    const { slug } = await params;
    const project = await findProject(slug);
    if (!project) return { title: 'Project not found' };
    return {
        title: `${project.title} | Project`,
        description: project.overview ?? project.techStack,
    };
}

const Chip: FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="rounded-full bg-cardPrimary border border-white/10 px-3 py-1 text-xs text-info">
        {children}
    </span>
);

const ProjectDetailPage: FC<Params> = async ({ params }) => {
    const { slug } = await params;
    const project = await findProject(slug);
    if (!project) notFound();

    const repo = githubRepoSlug(project.codeRepo ?? project.href ?? '');

    return (
        <div className="min-h-screen bg-body">
            <div className="mx-auto max-w-5xl px-5 py-8 grid gap-6">
                <Link
                    href="/"
                    className="flex items-center gap-2 text-sm text-secondary hover:text-highlight w-max"
                >
                    <ArrowLeft size={16} /> Back to portfolio
                </Link>

                {project.imageUrl && (
                    <Image
                        src={project.imageUrl}
                        alt={project.title}
                        width={1200}
                        height={630}
                        className="w-full h-auto max-h-96 object-cover rounded-xl border border-white/10"
                        priority
                    />
                )}

                <div className="grid gap-3">
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-100">
                        {project.title}
                    </h1>
                    <div className="flex flex-wrap gap-2">
                        {project.techStack.split(',').map((tech) => (
                            <Chip key={tech.trim()}>{tech.trim()}</Chip>
                        ))}
                    </div>
                    {project.href && (
                        <Link
                            href={project.href}
                            target="_blank"
                            className="flex items-center gap-2 text-sm text-btnHighlight hover:text-highlight w-max"
                        >
                            <ExternalLink size={14} /> View on GitHub
                        </Link>
                    )}
                </div>

                <ProjectTabs
                    overview={project.overview}
                    requirements={project.requirements}
                    documents={project.documents ?? []}
                    repo={repo}
                />
            </div>
        </div>
    );
};

export default ProjectDetailPage;
