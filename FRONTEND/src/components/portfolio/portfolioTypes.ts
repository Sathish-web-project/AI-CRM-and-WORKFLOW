export type PortfolioStatus =
  | 'Draft'
  | 'In Review'
  | 'Changes Requested'
  | 'Approved'
  | 'Published'
  | 'Unpublished'
  | 'Archived';

export type PortfolioMainTab =
  | 'overview'
  | 'all'
  | 'published'
  | 'draft'
  | 'featured'
  | 'archived'
  | 'categories'
  | 'case_studies'
  | 'media'
  | 'ai_assistant'
  | 'analytics'
  | 'settings';

export type TechGroupKey =
  | 'Frontend'
  | 'Backend'
  | 'Database'
  | 'Frameworks'
  | 'Programming Languages'
  | 'APIs'
  | 'Cloud Platforms'
  | 'DevOps Tools'
  | 'UI/UX Tools'
  | 'Other Technologies';

export const TECH_STACK_GROUPS: Record<TechGroupKey, string[]> = {
  Frontend: ['React', 'Next.js', 'Vue.js', 'Angular', 'Tailwind CSS', 'Framer Motion'],
  Backend: ['Node.js', 'Express.js', 'NestJS', 'Django', 'FastAPI', 'Spring Boot'],
  Database: ['PostgreSQL', 'Supabase', 'MongoDB', 'MySQL', 'Redis', 'Firebase'],
  Frameworks: ['React Native', 'Flutter', 'Electron', 'Remix', 'Astro', 'Laravel'],
  'Programming Languages': ['TypeScript', 'JavaScript', 'Python', 'Go', 'Java', 'Dart'],
  APIs: ['REST API', 'GraphQL', 'OpenAI API', 'Stripe', 'Razorpay', 'WebSockets'],
  'Cloud Platforms': ['AWS', 'Google Cloud', 'Vercel', 'Render', 'DigitalOcean', 'Cloudflare'],
  'DevOps Tools': ['Docker', 'GitHub Actions', 'Nginx', 'Kubernetes', 'Terraform', 'PM2'],
  'UI/UX Tools': ['Figma', 'Adobe XD', 'Framer', 'Webflow', 'Storybook'],
  'Other Technologies': ['MQTT', 'WebRTC', 'TensorFlow', 'LangChain', 'ElasticSearch'],
};

export interface PortfolioMediaItem {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size?: number;
  category: 'thumbnail' | 'cover' | 'desktop' | 'dashboard' | 'mobile' | 'tablet' | 'gallery' | 'video' | 'document';
  caption?: string;
  altText?: string;
  uploadedAt?: string;
  portfolioId?: string;
  portfolioTitle?: string;
  portfolioCode?: string;
  isCover?: boolean;
}

export interface PortfolioApprovalRecord {
  id: string;
  action: string;
  actor: string;
  notes?: string;
  previousStatus?: string;
  newStatus?: string;
  timestamp: string;
}

export interface PortfolioItem {
  id: string;
  portfolioCode: string;
  slug?: string;
  title: string;
  projectType?: string;
  clientId?: string;
  clientName: string;
  clientCompany?: string;
  clientContactPerson?: string;
  industry?: string;
  clientLogo?: string;
  clientWebsite?: string;
  clientTestimonial?: string;
  showClientName?: boolean;
  showClientLogo?: boolean;
  showProjectDetails?: boolean;
  clientApprovalStatus?: 'Approved' | 'Pending' | 'Rejected' | 'Not Required';
  category: string;
  thumbnail?: string;
  coverImage?: string;
  gallery?: string[];
  mediaItems?: PortfolioMediaItem[];
  demoVideoUrl?: string;
  documentationDocUrl?: string;
  description: string;
  shortDescription?: string;
  detailedDescription?: string;
  problemStatement?: string;
  solution?: string;
  objectives?: string;
  businessRequirements?: string;
  scope?: string;
  challenges?: string;
  solutionsProvided?: string;
  highlights?: string[];
  keyFeatures?: string[];
  deliverables?: string[];
  outcomes?: string;
  developmentApproach?: string;
  startDate?: string;
  completionDate: string;
  duration?: string;
  deliveryType?: string;
  milestones?: string[];
  completionStatus?: string;
  technologies: string[];
  techStack?: Partial<Record<TechGroupKey, string[]>>;
  projectUrl?: string;
  liveUrl?: string;
  demoUrl?: string;
  githubUrl?: string;
  documentationUrl?: string;
  relatedServiceId?: string;
  relatedServiceName?: string;
  relatedProjectId?: string;
  relatedProjectName?: string;
  achievements?: string[];
  businessImpact?: string;
  performanceImprovements?: string;
  measurableResults?: string;
  clientFeedback?: string;
  awards?: string;
  featured: boolean;
  featuredCoverImage?: string;
  featuredDescription?: string;
  homepageVisible?: boolean;
  displayPriority?: number;
  status: PortfolioStatus;
  previousStatus?: string;
  publicVisibility?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  socialImage?: string;
  caseStudy?: string;
  reviewNotes?: string;
  reviewedBy?: string;
  submittedBy?: string;
  createdBy?: string;
  approvals?: PortfolioApprovalRecord[];
  publishedAt?: string;
  archivedAt?: string;
  viewsCount?: number;
  publicViewsCount?: number;
  internalViewsCount?: number;
  demoClicksCount?: number;
  enquiriesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PortfolioCategoryItem {
  id: string;
  categoryCode: string;
  name: string;
  icon?: string;
  image?: string;
  description?: string;
  parentCategory?: string;
  displayOrder?: number;
  status: 'Active' | 'Inactive';
  color?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface CaseStudyItem {
  id: string;
  caseStudyCode: string;
  slug?: string;
  title: string;
  relatedPortfolioId?: string;
  relatedPortfolioTitle?: string;
  relatedServiceId?: string;
  relatedServiceName?: string;
  projectOverview?: string;
  clientBackground?: string;
  businessProblem?: string;
  objectives?: string;
  challenges?: string;
  proposedSolution?: string;
  developmentProcess?: string;
  technologies?: string[];
  keyFeatures?: string[];
  implementationDetails?: string;
  finalDeliverables?: string[];
  resultsAchievements?: string;
  clientFeedback?: string;
  gallery?: string[];
  status: 'Draft' | 'In Review' | 'Published' | 'Unpublished' | 'Archived';
  publishedAt?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PortfolioActivityItem {
  id: string;
  action: string;
  actor: string;
  actorRole?: string;
  portfolioId?: string;
  projectTitle?: string;
  previousStatus?: string;
  newStatus?: string;
  details?: string;
  timestamp: string;
}

export interface PortfolioNotificationItem {
  id: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High';
  title: string;
  message?: string;
  portfolioId?: string;
  projectTitle?: string;
  read: boolean;
  dismissed?: boolean;
  createdAt: string;
}

export interface PortfolioSettingsData {
  id?: string;
  general: {
    portfolioTitle: string;
    companyIntro: string;
    defaultCategory: string;
    defaultLayout: 'grid' | 'table';
    defaultStatus: PortfolioStatus;
  };
  branding: {
    companyLogo: string;
    portfolioBanner: string;
    defaultCoverImage: string;
    accentColor: string;
    typography: string;
  };
  seo: {
    defaultSeoTitle: string;
    defaultMetaDescription: string;
    urlStructure: string;
    socialSharingImage: string;
  };
  publishing: {
    defaultVisibility: boolean;
    requireReview: boolean;
    requireClientPermission: boolean;
    autoSyncWebsite: boolean;
  };
  media: {
    maxUploadSizeMb: number;
    supportedTypes: string[];
    optimizeDimensions: boolean;
    generateThumbnails: boolean;
  };
  notifications: {
    onCreated: boolean;
    onSubmittedForReview: boolean;
    onApproved: boolean;
    onPublished: boolean;
    onUpdated: boolean;
    onClientPermissionPending: boolean;
  };
  accessControl: Record<string, Record<string, boolean>>;
}

export function slugifyPortfolio(value: string): string {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function splitLines(val: string): string[] {
  return val
    .split(/\n|•/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getMissingPortfolioFields(item: Partial<PortfolioItem>): string[] {
  const missing: string[] = [];
  if (!String(item.title || '').trim()) missing.push('Title');
  if (!String(item.category || '').trim()) missing.push('Category');
  if (!String(item.shortDescription || item.description || '').trim()) missing.push('Description');
  if (!item.thumbnail && !item.coverImage) missing.push('Cover / Thumbnail Image');
  if (!item.technologies || item.technologies.length === 0) missing.push('Technologies');
  if (!String(item.challenges || item.problemStatement || '').trim()) missing.push('Challenges / Problem');
  if (!String(item.solutionsProvided || item.solution || '').trim()) missing.push('Solution Provided');
  if (item.clientApprovalStatus === 'Pending') missing.push('Client Approval Pending');
  return missing;
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Published':
    case 'Approved':
      return 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30';
    case 'In Review':
      return 'bg-amber-500/15 text-[var(--color-warning)] border-amber-500/30';
    case 'Changes Requested':
    case 'Rejected':
      return 'bg-rose-500/15 text-[var(--color-danger)] border-rose-500/30';
    case 'Archived':
    case 'Unpublished':
      return 'bg-slate-500/15 text-[var(--text-tertiary)] border-slate-500/25';
    default:
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
  }
}
