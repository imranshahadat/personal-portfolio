// Shared slug logic for project detail pages.
export function slugify(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/** Repo slug for the GitHub API ("owner/repo") from any GitHub URL. */
export function githubRepoSlug(url: string): string | null {
    const match = url.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/);
    return match ? `${match[1]}/${match[2].replace(/\.git$/, '')}` : null;
}
