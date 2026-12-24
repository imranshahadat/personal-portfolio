// Public content API used by every page and component.
// The heavy lifting (Postgres or JSON file, caching, validation) lives in
// ./storage — this facade keeps the import surface stable.
export {
    getContent,
    saveContent,
    storageMode,
    validateContent,
    clearContentCache,
    listRevisions,
    restoreRevision,
    projectRoot,
    StorageValidationError,
} from './storage';
export type { SaveResult, StorageMode } from './storage';
export type { PortfolioContent } from './schema';
export type {
    NavLink,
    ProjectItem,
    DocumentItem,
    MoreProjectItem,
    SkillItem,
    TechCategory,
} from './schema';
