export const DEFAULT_DESIGNATION_CATEGORIES = [
    'Executive Management',
    'Administration',
    'Human Resources',
    'Finance & Accounts',
    'Sales & Business Development',
    'Marketing',
    'Project Management',
    'Software Development',
    'Engineering & Technical',
    'UI/UX & Product Design',
    'Quality Assurance',
    'Customer Support',
    'Operations',
    'IT & Infrastructure',
    'Legal & Compliance'
] as const;

export const JOB_LEVELS = [
    'Board / Executive',
    'Director',
    'Head of Department',
    'Senior Management',
    'Manager',
    'Team Lead',
    'Senior Professional',
    'Mid-Level Professional',
    'Junior Professional',
    'Trainee / Intern'
] as const;

export type JobLevel = (typeof JOB_LEVELS)[number];

export const MANAGEMENT_LEVELS = new Set<string>([
    'Board / Executive',
    'Director',
    'Head of Department',
    'Senior Management',
    'Manager',
    'Team Lead',
    'Head',
    'Lead'
]);

export function normalizeJobLevel(raw?: string): string {
    if (!raw) return 'Mid-Level Professional';
    const map: Record<string, string> = {
        Junior: 'Junior Professional',
        'Mid-Level': 'Mid-Level Professional',
        Senior: 'Senior Professional',
        Lead: 'Team Lead',
        Head: 'Head of Department'
    };
    return map[raw] || raw;
}

export interface MasterDesignationTemplate {
    name: string;
    category: string;
    department: string;
    level: JobLevel;
    reportingTo: string;
    employmentType: 'Full-time' | 'Part-time' | 'Contract' | 'Intern';
    description: string;
}

export const MASTER_DESIGNATIONS: MasterDesignationTemplate[] = [
    // A. Executive Management
    { name: 'Chief Executive Officer (CEO)', category: 'Executive Management', department: 'Management', level: 'Board / Executive', reportingTo: 'Board', employmentType: 'Full-time', description: 'Sets overall corporate vision, strategy, and executive leadership for SR WEBWORKS.' },
    { name: 'Managing Director (MD)', category: 'Executive Management', department: 'Management', level: 'Board / Executive', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Oversees business operations, strategic partnerships, and company performance.' },
    { name: 'Chief Operating Officer (COO)', category: 'Executive Management', department: 'Operations', level: 'Board / Executive', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Directs daily operations, delivery efficiency, and cross-functional governance.' },
    { name: 'Chief Technology Officer (CTO)', category: 'Executive Management', department: 'Development', level: 'Board / Executive', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Owns technical vision, engineering architecture, and R&D strategy.' },
    { name: 'Chief Financial Officer (CFO)', category: 'Executive Management', department: 'Finance', level: 'Board / Executive', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Leads financial planning, treasury, compliance, and fiscal reporting.' },
    { name: 'Chief Marketing Officer (CMO)', category: 'Executive Management', department: 'Marketing', level: 'Board / Executive', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Drives brand positioning, demand generation, and market growth.' },
    { name: 'Chief Human Resources Officer (CHRO)', category: 'Executive Management', department: 'HR', level: 'Board / Executive', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Leads people strategy, culture, talent acquisition, and organizational design.' },
    { name: 'General Manager', category: 'Executive Management', department: 'Management', level: 'Senior Management', reportingTo: 'Chief Operating Officer (COO)', employmentType: 'Full-time', description: 'Manages multi-department operations, P&L alignment, and delivery KPIs.' },
    { name: 'Director', category: 'Executive Management', department: 'Management', level: 'Director', reportingTo: 'Managing Director (MD)', employmentType: 'Full-time', description: 'Provides executive oversight across key business verticals.' },
    { name: 'Vice President', category: 'Executive Management', department: 'Management', level: 'Senior Management', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Spearheads strategic growth initiatives and division leadership.' },

    // B. Administration & Human Resources
    { name: 'HR Director', category: 'Human Resources', department: 'HR', level: 'Director', reportingTo: 'Chief Human Resources Officer (CHRO)', employmentType: 'Full-time', description: 'Directs HR policy, workforce planning, and compliance.' },
    { name: 'HR Manager', category: 'Human Resources', department: 'HR', level: 'Manager', reportingTo: 'HR Director', employmentType: 'Full-time', description: 'Handles hiring, onboarding, attendance, leave governance, and team culture.' },
    { name: 'HR Executive', category: 'Human Resources', department: 'HR', level: 'Mid-Level Professional', reportingTo: 'HR Manager', employmentType: 'Full-time', description: 'Supports day-to-day HR operations, records, and employee engagement.' },
    { name: 'HR Recruiter', category: 'Human Resources', department: 'HR', level: 'Mid-Level Professional', reportingTo: 'HR Manager', employmentType: 'Full-time', description: 'Manages candidate sourcing, screening, and interview coordination.' },
    { name: 'HR Assistant', category: 'Human Resources', department: 'HR', level: 'Junior Professional', reportingTo: 'HR Executive', employmentType: 'Full-time', description: 'Assists with HR documentation, onboarding logistics, and attendance logs.' },
    { name: 'Administration Manager', category: 'Administration', department: 'Operations', level: 'Manager', reportingTo: 'General Manager', employmentType: 'Full-time', description: 'Manages workplace facilities, vendor contracts, and office operations.' },
    { name: 'Administration Executive', category: 'Administration', department: 'Operations', level: 'Mid-Level Professional', reportingTo: 'Administration Manager', employmentType: 'Full-time', description: 'Coordinates administrative workflows and asset logistics.' },
    { name: 'Office Manager', category: 'Administration', department: 'Operations', level: 'Manager', reportingTo: 'Administration Manager', employmentType: 'Full-time', description: 'Ensures smooth day-to-day office management and staff support.' },
    { name: 'Office Administrator', category: 'Administration', department: 'Operations', level: 'Junior Professional', reportingTo: 'Office Manager', employmentType: 'Full-time', description: 'Handles front-desk operations, supplies, and scheduling.' },

    // C. Finance & Accounts
    { name: 'Finance Manager', category: 'Finance & Accounts', department: 'Finance', level: 'Manager', reportingTo: 'Chief Financial Officer (CFO)', employmentType: 'Full-time', description: 'Oversees budgeting, cash flow, financial audits, and statutory filings.' },
    { name: 'Accounts Manager', category: 'Finance & Accounts', department: 'Finance', level: 'Manager', reportingTo: 'Finance Manager', employmentType: 'Full-time', description: 'Manages general ledger, reconciliations, invoicing, and payouts.' },
    { name: 'Senior Accountant', category: 'Finance & Accounts', department: 'Finance', level: 'Senior Professional', reportingTo: 'Accounts Manager', employmentType: 'Full-time', description: 'Handles GST compliance, tax filings, and financial reporting.' },
    { name: 'Accountant', category: 'Finance & Accounts', department: 'Finance', level: 'Mid-Level Professional', reportingTo: 'Accounts Manager', employmentType: 'Full-time', description: 'Manages invoicing, GST compliance, expense audits, and client payments.' },
    { name: 'Junior Accountant', category: 'Finance & Accounts', department: 'Finance', level: 'Junior Professional', reportingTo: 'Senior Accountant', employmentType: 'Full-time', description: 'Records vouchers, receipts, and assists with ledger reconciliations.' },
    { name: 'Accounts Executive', category: 'Finance & Accounts', department: 'Finance', level: 'Mid-Level Professional', reportingTo: 'Accounts Manager', employmentType: 'Full-time', description: 'Coordinates receivables, vendor bills, and bank reconciliations.' },
    { name: 'Payroll Executive', category: 'Finance & Accounts', department: 'Finance', level: 'Mid-Level Professional', reportingTo: 'Finance Manager', employmentType: 'Full-time', description: 'Processes monthly payroll, reimbursements, and statutory deductions.' },
    { name: 'Billing Executive', category: 'Finance & Accounts', department: 'Finance', level: 'Mid-Level Professional', reportingTo: 'Accounts Manager', employmentType: 'Full-time', description: 'Generates client invoices, payment links, and follow-up schedules.' },
    { name: 'Finance Assistant', category: 'Finance & Accounts', department: 'Finance', level: 'Junior Professional', reportingTo: 'Finance Manager', employmentType: 'Full-time', description: 'Supports financial documentation and expense verification.' },
    { name: 'Financial Analyst', category: 'Finance & Accounts', department: 'Finance', level: 'Senior Professional', reportingTo: 'Finance Manager', employmentType: 'Full-time', description: 'Analyzes profitability, forecasting, and operational margins.' },

    // D. Sales & Business Development
    { name: 'Sales Director', category: 'Sales & Business Development', department: 'Sales', level: 'Director', reportingTo: 'Chief Executive Officer (CEO)', employmentType: 'Full-time', description: 'Leads global revenue strategy, sales targets, and enterprise accounts.' },
    { name: 'Sales Manager', category: 'Sales & Business Development', department: 'Sales', level: 'Head of Department', reportingTo: 'Sales Director', employmentType: 'Full-time', description: 'Leads client acquisition, pipeline targets, and deal closures.' },
    { name: 'Assistant Sales Manager', category: 'Sales & Business Development', department: 'Sales', level: 'Manager', reportingTo: 'Sales Manager', employmentType: 'Full-time', description: 'Supports team coaching, pipeline reviews, and client negotiations.' },
    { name: 'Business Development Manager', category: 'Sales & Business Development', department: 'Sales', level: 'Manager', reportingTo: 'Sales Director', employmentType: 'Full-time', description: 'Develops strategic partnerships and enterprise lead funnels.' },
    { name: 'Business Development Executive', category: 'Sales & Business Development', department: 'Sales', level: 'Mid-Level Professional', reportingTo: 'Business Development Manager', employmentType: 'Full-time', description: 'Drives outbound prospecting, client pitches, and proposals.' },
    { name: 'Sales Executive', category: 'Sales & Business Development', department: 'Sales', level: 'Mid-Level Professional', reportingTo: 'Sales Manager', employmentType: 'Full-time', description: 'Qualifies leads, conducts demos, and closes client agreements.' },
    { name: 'Account Manager', category: 'Sales & Business Development', department: 'Sales', level: 'Mid-Level Professional', reportingTo: 'Sales Manager', employmentType: 'Full-time', description: 'Owns post-sale client satisfaction, renewals, and account growth.' },
    { name: 'Client Relationship Manager', category: 'Sales & Business Development', department: 'Sales', level: 'Senior Professional', reportingTo: 'Sales Director', employmentType: 'Full-time', description: 'Maintains executive client relationships and long-term retention.' },
    { name: 'Key Account Manager', category: 'Sales & Business Development', department: 'Sales', level: 'Senior Professional', reportingTo: 'Sales Director', employmentType: 'Full-time', description: 'Manages top-tier strategic accounts and multi-project retainers.' },
    { name: 'Lead Generation Executive', category: 'Sales & Business Development', department: 'Sales', level: 'Junior Professional', reportingTo: 'Sales Manager', employmentType: 'Full-time', description: 'Researches prospects and enriches inbound/outbound CRM leads.' },

    // E. Marketing & Digital Marketing
    { name: 'Marketing Director', category: 'Marketing', department: 'Marketing', level: 'Director', reportingTo: 'Chief Marketing Officer (CMO)', employmentType: 'Full-time', description: 'Directs multi-channel marketing strategy and brand ROI.' },
    { name: 'Marketing Manager', category: 'Marketing', department: 'Marketing', level: 'Manager', reportingTo: 'Marketing Director', employmentType: 'Full-time', description: 'Plans campaigns, content calendars, and demand generation.' },
    { name: 'Digital Marketing Manager', category: 'Marketing', department: 'Marketing', level: 'Manager', reportingTo: 'Marketing Director', employmentType: 'Full-time', description: 'Oversees paid ads, SEO, social funnels, and conversion analytics.' },
    { name: 'SEO Specialist', category: 'Marketing', department: 'Marketing', level: 'Senior Professional', reportingTo: 'Digital Marketing Manager', employmentType: 'Full-time', description: 'Leads technical SEO, keyword architecture, and organic growth.' },
    { name: 'SEO Executive', category: 'Marketing', department: 'Marketing', level: 'Mid-Level Professional', reportingTo: 'SEO Specialist', employmentType: 'Full-time', description: 'Executes on-page/off-page optimization and search reporting.' },
    { name: 'Social Media Manager', category: 'Marketing', department: 'Marketing', level: 'Manager', reportingTo: 'Marketing Manager', employmentType: 'Full-time', description: 'Owns social strategy, brand voice, and community engagement.' },
    { name: 'Social Media Executive', category: 'Marketing', department: 'Marketing', level: 'Mid-Level Professional', reportingTo: 'Social Media Manager', employmentType: 'Full-time', description: 'Publishes campaigns, reels, and daily audience engagement.' },
    { name: 'Content Writer', category: 'Marketing', department: 'Marketing', level: 'Mid-Level Professional', reportingTo: 'Marketing Manager', employmentType: 'Full-time', description: 'Authors blogs, case studies, landing copy, and product messaging.' },
    { name: 'Performance Marketing Executive', category: 'Marketing', department: 'Marketing', level: 'Mid-Level Professional', reportingTo: 'Digital Marketing Manager', employmentType: 'Full-time', description: 'Optimizes Meta, Google, and LinkedIn ad campaigns for ROAS.' },

    // F. Project Management
    { name: 'Project Director', category: 'Project Management', department: 'Management', level: 'Director', reportingTo: 'Chief Operating Officer (COO)', employmentType: 'Full-time', description: 'Oversees enterprise delivery portfolios, SLAs, and client escalation.' },
    { name: 'Project Manager', category: 'Project Management', department: 'Management', level: 'Manager', reportingTo: 'Project Director', employmentType: 'Full-time', description: 'Coordinates delivery timelines, budgets, milestones, and client comms.' },
    { name: 'Assistant Project Manager', category: 'Project Management', department: 'Management', level: 'Team Lead', reportingTo: 'Project Manager', employmentType: 'Full-time', description: 'Assists with sprint tracking, client updates, and risk follow-ups.' },
    { name: 'Senior Project Coordinator', category: 'Project Management', department: 'Management', level: 'Senior Professional', reportingTo: 'Project Manager', employmentType: 'Full-time', description: 'Coordinates cross-team task handoffs and release schedules.' },
    { name: 'Project Coordinator', category: 'Project Management', department: 'Management', level: 'Mid-Level Professional', reportingTo: 'Project Manager', employmentType: 'Full-time', description: 'Maintains project trackers, meeting notes, and milestone checklists.' },
    { name: 'Scrum Master', category: 'Project Management', department: 'Management', level: 'Team Lead', reportingTo: 'Project Director', employmentType: 'Full-time', description: 'Facilitates Agile ceremonies, removes blockers, and tracks velocity.' },
    { name: 'Product Manager', category: 'Project Management', department: 'Management', level: 'Manager', reportingTo: 'Project Director', employmentType: 'Full-time', description: 'Defines product roadmap, PRDs, and user value prioritization.' },
    { name: 'Product Owner', category: 'Project Management', department: 'Management', level: 'Team Lead', reportingTo: 'Product Manager', employmentType: 'Full-time', description: 'Owns product backlog refinement and sprint acceptance criteria.' },
    { name: 'Business Analyst', category: 'Project Management', department: 'Management', level: 'Mid-Level Professional', reportingTo: 'Product Manager', employmentType: 'Full-time', description: 'Translates client requirements into technical user stories and flows.' },

    // G. Software Development & Engineering
    { name: 'Technical Director', category: 'Engineering & Technical', department: 'Development', level: 'Director', reportingTo: 'Chief Technology Officer (CTO)', employmentType: 'Full-time', description: 'Directs engineering standards, system scalability, and technical delivery.' },
    { name: 'Engineering Manager', category: 'Engineering & Technical', department: 'Development', level: 'Manager', reportingTo: 'Technical Director', employmentType: 'Full-time', description: 'Leads engineering squads, sprint execution, and developer mentorship.' },
    { name: 'Technical Lead', category: 'Software Development', department: 'Development', level: 'Team Lead', reportingTo: 'Engineering Manager', employmentType: 'Full-time', description: 'Owns architecture, release quality, code reviews, and technical delivery.' },
    { name: 'Software Architect', category: 'Engineering & Technical', department: 'Development', level: 'Senior Management', reportingTo: 'Chief Technology Officer (CTO)', employmentType: 'Full-time', description: 'Designs distributed system architecture, cloud topology, and security.' },
    { name: 'Senior Software Developer', category: 'Software Development', department: 'Development', level: 'Senior Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Builds scalable modules, reviews PRs, and mentors junior engineers.' },
    { name: 'Software Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Develops full-lifecycle features and automated unit tests.' },
    { name: 'Junior Software Developer', category: 'Software Development', department: 'Development', level: 'Junior Professional', reportingTo: 'Senior Software Developer', employmentType: 'Full-time', description: 'Implements UI components and API endpoints under technical guidance.' },
    { name: 'Full Stack Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Delivers end-to-end frontend, backend, and database features.' },
    { name: 'Frontend Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Builds accessible, high-performance web user interfaces.' },
    { name: 'Backend Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Architects APIs, business services, authentication, and data layers.' },
    { name: 'React Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Specializes in React, TypeScript, state architecture, and Vite/Next apps.' },
    { name: 'Node.js Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Specializes in Node.js, Express, REST/GraphQL APIs, and PostgreSQL.' },
    { name: 'Python Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Develops Python services, AI pipelines, and automation workflows.' },
    { name: 'PHP Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Maintains and builds PHP/Laravel web applications and CMS integrations.' },
    { name: 'Mobile App Developer', category: 'Software Development', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'Technical Lead', employmentType: 'Full-time', description: 'Builds cross-platform iOS/Android mobile apps and API integrations.' },
    { name: 'DevOps Engineer', category: 'IT & Infrastructure', department: 'Development', level: 'Senior Professional', reportingTo: 'Technical Director', employmentType: 'Full-time', description: 'Manages CI/CD, Docker/cloud deployments, monitoring, and security.' },
    { name: 'Database Administrator', category: 'IT & Infrastructure', department: 'Development', level: 'Senior Professional', reportingTo: 'Technical Director', employmentType: 'Full-time', description: 'Ensures database indexing, backups, replication, and query health.' },
    { name: 'System Administrator', category: 'IT & Infrastructure', department: 'Operations', level: 'Mid-Level Professional', reportingTo: 'DevOps Engineer', employmentType: 'Full-time', description: 'Administers servers, access controls, networks, and IT endpoints.' },

    // H. UI/UX & Design
    { name: 'UI/UX Design Manager', category: 'UI/UX & Product Design', department: 'Design', level: 'Manager', reportingTo: 'Project Director', employmentType: 'Full-time', description: 'Leads design systems, UX research, and product design quality.' },
    { name: 'Senior UI/UX Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Senior Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Crafts end-to-end user journeys, prototypes, and enterprise UI.' },
    { name: 'UI/UX Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Mid-Level Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Creates user flows, wireframes, and interactive design systems.' },
    { name: 'Product Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Senior Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Owns product UX strategy from discovery through ship.' },
    { name: 'Web Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Mid-Level Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Designs responsive marketing pages, portals, and web themes.' },
    { name: 'Graphic Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Mid-Level Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Produces brand creatives, pitch decks, and marketing visuals.' },
    { name: 'Visual Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Mid-Level Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Refines visual hierarchy, typography, and brand iconography.' },
    { name: 'Motion Graphics Designer', category: 'UI/UX & Product Design', department: 'Design', level: 'Mid-Level Professional', reportingTo: 'UI/UX Design Manager', employmentType: 'Full-time', description: 'Creates product demo animations, micro-interactions, and video graphics.' },

    // I. Quality Assurance
    { name: 'QA Manager', category: 'Quality Assurance', department: 'Development', level: 'Manager', reportingTo: 'Technical Director', employmentType: 'Full-time', description: 'Defines QA governance, release sign-off criteria, and test automation.' },
    { name: 'QA Lead', category: 'Quality Assurance', department: 'Development', level: 'Team Lead', reportingTo: 'QA Manager', employmentType: 'Full-time', description: 'Coordinates regression cycles, test plans, and defect triage.' },
    { name: 'Senior QA Engineer', category: 'Quality Assurance', department: 'Development', level: 'Senior Professional', reportingTo: 'QA Lead', employmentType: 'Full-time', description: 'Builds test frameworks, API test suites, and security checks.' },
    { name: 'QA Engineer', category: 'Quality Assurance', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'QA Lead', employmentType: 'Full-time', description: 'Executes functional, cross-browser, and integration testing.' },
    { name: 'Manual Tester', category: 'Quality Assurance', department: 'Development', level: 'Junior Professional', reportingTo: 'QA Lead', employmentType: 'Full-time', description: 'Performs exploratory UI testing, bug reproduction, and verification.' },
    { name: 'Automation Tester', category: 'Quality Assurance', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'QA Lead', employmentType: 'Full-time', description: 'Maintains E2E browser and API test automation suites.' },
    { name: 'Software Test Engineer', category: 'Quality Assurance', department: 'Development', level: 'Mid-Level Professional', reportingTo: 'QA Lead', employmentType: 'Full-time', description: 'Validates software reliability, performance, and edge cases.' },

    // J. Customer Support & Operations
    { name: 'Operations Manager', category: 'Operations', department: 'Operations', level: 'Manager', reportingTo: 'Chief Operating Officer (COO)', employmentType: 'Full-time', description: 'Oversees operational SLAs, resource allocation, and service delivery.' },
    { name: 'Operations Executive', category: 'Operations', department: 'Operations', level: 'Mid-Level Professional', reportingTo: 'Operations Manager', employmentType: 'Full-time', description: 'Executes daily operational workflows and process coordination.' },
    { name: 'Customer Support Manager', category: 'Customer Support', department: 'Operations', level: 'Manager', reportingTo: 'Operations Manager', employmentType: 'Full-time', description: 'Leads client support queues, SLA adherence, and CSAT metrics.' },
    { name: 'Customer Support Executive', category: 'Customer Support', department: 'Operations', level: 'Mid-Level Professional', reportingTo: 'Customer Support Manager', employmentType: 'Full-time', description: 'Resolves client tickets, onboarding questions, and issue follow-ups.' },
    { name: 'Technical Support Engineer', category: 'Customer Support', department: 'Operations', level: 'Mid-Level Professional', reportingTo: 'Customer Support Manager', employmentType: 'Full-time', description: 'Troubleshoots technical production issues and configuration queries.' },
    { name: 'Customer Success Manager', category: 'Customer Support', department: 'Sales', level: 'Manager', reportingTo: 'Sales Director', employmentType: 'Full-time', description: 'Ensures client adoption, value realization, and long-term retention.' },
    { name: 'Service Coordinator', category: 'Customer Support', department: 'Operations', level: 'Mid-Level Professional', reportingTo: 'Operations Manager', employmentType: 'Full-time', description: 'Coordinates AMC schedules, client requests, and service handoffs.' }
];
