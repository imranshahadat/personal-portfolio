import { z } from 'zod';

/**
 * Single source of truth for the shape of `src/data/portfolio.json`.
 * The site renders from it and the /admin editor validates against it —
 * update content in the JSON (or via /admin), never in components.
 */

export const navLinkSchema = z.object({
    label: z.string().min(1),
    href: z.string().min(1),
    icon: z.string().min(1),
    color: z.string().optional(),
});

export const badgeSchema = z.object({
    icon: z.string().min(1),
    label: z.string().min(1),
});

export const statSchema = z.object({
    icon: z.string().min(1),
    strong: z.string().min(1),
    text: z.string(),
});

export const profileSchema = z.object({
    name: z.string().min(1),
    email: z.string().min(1),
    phone: z.string().min(1),
    phoneHref: z.string().min(1),
    location: z.string().min(1),
    availability: z.string().min(1),
    linkedin: z.string().min(1),
    github: z.string().min(1),
    avatar: z.string().min(1),
    coverImage: z.string().min(1),
    cvFile: z.string().min(1),
    cvLabel: z.string().min(1),
});

export const heroSchema = z.object({
    videoId: z.string().min(1),
    videoTitle: z.string().min(1),
    heading: z.string().min(1),
    badges: z.array(badgeSchema),
    intro: z.string().min(1),
});

export const experienceSchema = z.object({
    title: z.string().min(1),
    role: z.string().min(1),
    company: z.string().min(1),
    period: z.string().min(1),
    location: z.string().min(1),
    highlights: z.array(z.string().min(1)),
    stack: z.array(z.string().min(1)),
});

// Project documents (PDFs, diagrams…) shown on the detail page.
// `path` is a site path, e.g. /uploads/doc-173…pdf from an upload.
export const documentItemSchema = z.object({
    label: z.string().min(1),
    kind: z.enum(['pdf', 'image', 'diagram', 'text']),
    path: z.string().min(1),
    description: z.string().optional(),
});

export const projectRequirementsSchema = z.object({
    functional: z.array(z.string().min(1)),
    nonFunctional: z.array(z.string().min(1)),
});

export const projectSchema = z.object({
    title: z.string().min(1),
    techStack: z.string().min(1),
    imageUrl: z.string().optional(),
    href: z.string().optional(),
    // Detail-page extras (all optional — a plain card needs none of them).
    // URL used by /projects/<slug>; derived from the title when absent.
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
    overview: z.string().optional(),
    requirements: projectRequirementsSchema.optional(),
    documents: z.array(documentItemSchema).optional(),
    // GitHub repo for the code-structure tree; falls back to `href` when
    // it is a github.com URL.
    codeRepo: z.string().optional(),
});

export const moreProjectSchema = z.object({
    title: z.string().min(1),
    techStack: z.string().min(1),
    icon: z.string().optional(),
    href: z.string().optional(),
});

export const techCategorySchema = z.object({
    title: z.string().min(1),
    color: z.string().min(1),
    tech: z.array(z.string().min(1)),
});

export const skillItemSchema = z.object({
    title: z.string().min(1),
    src: z.string().min(1),
    exp: z.string().min(1),
    href: z.string().optional(),
});

export const skillSectionSchema = z.object({
    title: z.string().min(1),
    items: z.array(skillItemSchema),
});

export const educationSchema = z.object({
    title: z.string().min(1),
    degreeTitle: z.string().min(1),
    school: z.string().min(1),
    status: z.string().min(1),
    certificationsTitle: z.string().min(1),
    certifications: z.array(z.string().min(1)),
});

export const sidebarSchema = z.object({
    nav: z.array(navLinkSchema),
    contactTitle: z.string().min(1),
    contactLinks: z.array(navLinkSchema),
    note: z.string().min(1),
});

export const navbarSchema = z.object({
    searchPlaceholder: z.string().min(1),
    contactButton: z.string().min(1),
});

export const contactFormSchema = z.object({
    recipient: z.string().min(1),
    subject: z.string().min(1),
});

export const contentSchema = z.object({
    metadata: z.object({
        title: z.string().min(1),
        description: z.string().min(1),
    }),
    profile: profileSchema,
    hero: heroSchema,
    stats: z.array(statSchema),
    experience: experienceSchema,
    projects: z.object({
        title: z.string().min(1),
        items: z.array(projectSchema),
    }),
    moreProjects: z.object({
        title: z.string().min(1),
        items: z.array(moreProjectSchema),
    }),
    techStack: z.object({
        title: z.string().min(1),
        categories: z.array(techCategorySchema),
    }),
    skillSections: z.array(skillSectionSchema),
    education: educationSchema,
    sidebar: sidebarSchema,
    navbar: navbarSchema,
    contactForm: contactFormSchema,
});

// Zod strips keys that are not in the schema. For an editable content file
// that would silently discard typos, so callers compare paths before/after
// parsing and reject the save if anything was dropped.
function valuePaths(value: unknown, prefix = ''): Set<string> {
    const paths = new Set<string>();
    if (Array.isArray(value)) {
        value.forEach((item, index) => {
            const path = `${prefix}.${index}`;
            paths.add(path);
            valuePaths(item, path).forEach((nested) => paths.add(nested));
        });
    } else if (value !== null && typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
            const path = prefix ? `${prefix}.${key}` : key;
            paths.add(path);
            valuePaths(child, path).forEach((nested) => paths.add(nested));
        }
    }
    return paths;
}

export function unknownKeyPaths(candidate: unknown, parsed: unknown): string[] {
    const before = Array.from(valuePaths(candidate));
    const after = valuePaths(parsed);
    const unknown = before.filter((path) => !after.has(path));
    // Only report the top-most dropped path of each dropped subtree.
    return unknown.filter(
        (path) => !unknown.some((other) => path.startsWith(`${other}.`))
    );
}

export type PortfolioContent = z.infer<typeof contentSchema>;
export type NavLink = z.infer<typeof navLinkSchema>;
export type ProjectItem = z.infer<typeof projectSchema>;
export type DocumentItem = z.infer<typeof documentItemSchema>;
export type MoreProjectItem = z.infer<typeof moreProjectSchema>;
export type SkillItem = z.infer<typeof skillItemSchema>;
export type TechCategory = z.infer<typeof techCategorySchema>;
