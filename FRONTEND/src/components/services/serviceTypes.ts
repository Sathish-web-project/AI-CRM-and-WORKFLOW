export type ServiceStatus = 'Draft' | 'Active' | 'Inactive' | 'Archived';

export type PricingModel =
  | 'Fixed Price'
  | 'Hourly Price'
  | 'Monthly Subscription'
  | 'Yearly Subscription'
  | 'Project-Based Pricing'
  | 'Custom Pricing'
  | 'Free Consultation';

export type DeliveryMethod = 'Remote / Cloud' | 'On-Site' | 'Hybrid' | 'Managed Retainer' | 'Turnkey SaaS';

export interface ServiceItem {
  id: string;
  serviceCode: string;
  name: string;
  category: string;
  image?: string;
  iconName?: string;
  tags?: string[];
  shortDescription: string;
  detailedDescription: string;
  // Section B – Service Details
  serviceType?: string;
  technologies: string[];
  toolsPlatforms?: string[];
  features: string[];
  coreFunctionalities?: string[];
  deliverables?: string[];
  targetAudience?: string;
  industry?: string;
  prerequisites?: string;
  supportAvailability?: string;
  // Section C – Pricing
  pricingModel: PricingModel | string;
  startingPrice: number;
  maxPrice?: number | null;
  currency?: string;
  taxConfig?: string;
  discountAvailable?: boolean;
  discountLabel?: string;
  additionalCharges?: string;
  pricingValidity?: string;
  // Section D – Delivery
  estimatedDuration: string;
  minDeliveryDays?: number | null;
  maxDeliveryDays?: number | null;
  deliveryMethod?: string;
  revisionsCount?: string;
  maintenanceAvailable?: boolean;
  supportPeriod?: string;
  warrantyTerms?: string;
  // Section E – Visibility & Status
  status: ServiceStatus;
  featured: boolean;
  displayOnWebsite?: boolean;
  availableForSales?: boolean;
  // Section F – SEO
  seoTitle?: string;
  metaDescription?: string;
  seoKeywords?: string;
  urlSlug?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceCategoryItem {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  status?: 'Active' | 'Inactive';
  createdAt?: string;
}

export interface ServicePackageItem {
  id: string;
  packageCode: string;
  serviceId?: string;
  serviceName: string;
  tier: 'Basic' | 'Standard' | 'Enterprise' | 'Custom';
  name: string;
  price: number;
  billingCycle: string;
  deliveryDays: number;
  revisions: string;
  support: string;
  features: string[];
  highlighted?: boolean;
}

export type ProposalStatus = 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired';

export interface ServiceProposalItem {
  id: string;
  proposalNumber: string;
  title: string;
  serviceId?: string;
  serviceName: string;
  packageId?: string;
  packageName?: string;
  clientName: string;
  clientEmail?: string;
  leadId?: string;
  amount: number;
  taxRate: number;
  totalAmount: number;
  validUntil: string;
  estimatedTimeline: string;
  scopeItems: string[];
  summary: string;
  status: ProposalStatus;
  linkedDealId?: string;
  linkedProjectId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceActivityItem {
  id: string;
  actor: string;
  action: string;
  serviceName: string;
  details: string;
  timestamp: string;
}

export interface AIRecommendationMatch {
  serviceId: string;
  serviceCode: string;
  name: string;
  category: string;
  pricingModel: string;
  startingPrice: number;
  estimatedDuration: string;
  matchScore: number;
  matchedKeywords: string[];
  reason: string;
}

export const PRICING_MODELS: PricingModel[] = [
  'Fixed Price',
  'Hourly Price',
  'Monthly Subscription',
  'Yearly Subscription',
  'Project-Based Pricing',
  'Custom Pricing',
  'Free Consultation',
];

export const SERVICE_STATUSES: ServiceStatus[] = ['Draft', 'Active', 'Inactive', 'Archived'];

export const DELIVERY_METHODS: DeliveryMethod[] = [
  'Remote / Cloud',
  'On-Site',
  'Hybrid',
  'Managed Retainer',
  'Turnkey SaaS',
];

export const CURRENCY_OPTIONS = ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)', 'AED'];

export const SERVICE_TYPES = [
  'Custom Engineering',
  'Consulting & Advisory',
  'SaaS Implementation',
  'Design & Branding',
  'Managed Support & SLA',
  'AI & Automation',
];

export const SERVICE_ICON_OPTIONS = [
  'Briefcase',
  'Globe',
  'Code2',
  'Palette',
  'ShoppingBag',
  'Sparkles',
  'Smartphone',
  'TrendingUp',
  'Database',
  'ShieldCheck',
];

export const TECH_PRESETS = [
  'React',
  'Next.js',
  'TypeScript',
  'Node.js',
  'Python',
  'Java',
  'PostgreSQL',
  'Supabase',
  'Flutter',
  'OpenAI',
  'Tailwind CSS',
];

export const TOOL_PRESETS = [
  'Figma',
  'Docker',
  'AWS / GCP',
  'Stripe / Razorpay',
  'GitHub Actions',
  'Vercel',
  'Postman',
];

export const slugifyServiceName = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const splitLines = (text: string) =>
  text
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
