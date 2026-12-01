-- Run this SQL in your Supabase Dashboard -> SQL Editor:
-- https://supabase.com/dashboard/project/caotufiislsqrcaznald/sql/new

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users table for authentication
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  "passwordHash" text NOT NULL,
  "firstName" text,
  "lastName" text,
  avatar text,
  role text NOT NULL DEFAULT 'ADMIN',
  "isActive" boolean NOT NULL DEFAULT true,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "failedLoginAttempts" integer NOT NULL DEFAULT 0,
  "lockedUntil" timestamptz,
  "passwordResetToken" text,
  "passwordResetExpires" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

-- 2. Refresh tokens table
CREATE TABLE IF NOT EXISTS public.refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,
  "userId" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  "expiresAt" timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

-- 3. Login history table
CREATE TABLE IF NOT EXISTS public.login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" uuid,
  "emailAttempt" text,
  "ipAddress" text,
  "userAgent" text,
  success boolean NOT NULL DEFAULT false,
  reason text,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

-- 4. Missing Work / AI tables used by the backend
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  client text,
  progress integer NOT NULL DEFAULT 0,
  status text DEFAULT 'On Track',
  phase text DEFAULT 'DESIGN',
  budget numeric DEFAULT 0,
  risk text DEFAULT 'Low',
  "dueDate" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.automations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  status text NOT NULL DEFAULT 'Active',
  runs integer NOT NULL DEFAULT 0,
  success integer NOT NULL DEFAULT 100,
  description text,
  nodes jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.aichats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL,
  content text NOT NULL,
  time text,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

-- Disable RLS so backend API requests succeed (or configure service_role key + RLS policies)
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.refresh_tokens DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.automations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.aichats DISABLE ROW LEVEL SECURITY;

-- 6. Extend meetings & tasks tables for full Meeting Management features
ALTER TABLE public.meetings
  ADD COLUMN IF NOT EXISTS "meetingType" text DEFAULT 'Client Meeting',
  ADD COLUMN IF NOT EXISTS "relatedClient" text,
  ADD COLUMN IF NOT EXISTS "relatedLead" text,
  ADD COLUMN IF NOT EXISTS "meetingDate" text,
  ADD COLUMN IF NOT EXISTS "startTime" text,
  ADD COLUMN IF NOT EXISTS "endTime" text,
  ADD COLUMN IF NOT EXISTS "meetingMode" text DEFAULT 'Online',
  ADD COLUMN IF NOT EXISTS "meetingLink" text,
  ADD COLUMN IF NOT EXISTS "location" text,
  ADD COLUMN IF NOT EXISTS "assignedEmployee" text,
  ADD COLUMN IF NOT EXISTS "participants" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "agenda" text,
  ADD COLUMN IF NOT EXISTS "reminder" text DEFAULT '30 min',
  ADD COLUMN IF NOT EXISTS "meetingNotes" text,
  ADD COLUMN IF NOT EXISTS "outcomes" text,
  ADD COLUMN IF NOT EXISTS "history" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "invitationSent" boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS "updatedAt" timestamptz DEFAULT now();

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS "title" text,
  ADD COLUMN IF NOT EXISTS "description" text,
  ADD COLUMN IF NOT EXISTS "company" text,
  ADD COLUMN IF NOT EXISTS "relatedClient" text,
  ADD COLUMN IF NOT EXISTS "relatedLead" text,
  ADD COLUMN IF NOT EXISTS "relatedProject" text,
  ADD COLUMN IF NOT EXISTS "priority" text DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'To Do',
  ADD COLUMN IF NOT EXISTS "isOverdue" boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS "startDate" text,
  ADD COLUMN IF NOT EXISTS "dueDate" timestamptz,
  ADD COLUMN IF NOT EXISTS "assignedTo" text,
  ADD COLUMN IF NOT EXISTS "createdBy" text DEFAULT 'Admin',
  ADD COLUMN IF NOT EXISTS "estimatedHours" numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "attachments" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "checklist" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "comments" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "history" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "reminder" text DEFAULT '1 day before',
  ADD COLUMN IF NOT EXISTS "sourceMeetingId" text,
  ADD COLUMN IF NOT EXISTS "completedAt" timestamptz,
  ADD COLUMN IF NOT EXISTS "updatedAt" timestamptz DEFAULT now();

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS "projectCode" text,
  ADD COLUMN IF NOT EXISTS "description" text,
  ADD COLUMN IF NOT EXISTS "client" text,
  ADD COLUMN IF NOT EXISTS "projectManager" text,
  ADD COLUMN IF NOT EXISTS "teamMembers" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "startDate" text,
  ADD COLUMN IF NOT EXISTS "dueDate" text,
  ADD COLUMN IF NOT EXISTS "priority" text DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS "budget" numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'Active',
  ADD COLUMN IF NOT EXISTS "progress" numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "technologies" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "attachments" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "milestones" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "discussions" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "expenses" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "history" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "updatedAt" timestamptz DEFAULT now();

-- 7. Extend users table & add Finance + HR + RBAC tables
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS "username" text,
  ADD COLUMN IF NOT EXISTS "employeeId" text,
  ADD COLUMN IF NOT EXISTS "department" text,
  ADD COLUMN IF NOT EXISTS "designation" text,
  ADD COLUMN IF NOT EXISTS "twoFactorEnabled" boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'Active',
  ADD COLUMN IF NOT EXISTS "invitationSent" boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS "lastLogin" timestamptz;

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "expenseCode" text,
  title text NOT NULL,
  category text DEFAULT 'Other',
  employee text,
  department text,
  project text,
  "expenseDate" text,
  amount numeric NOT NULL DEFAULT 0,
  "paymentMethod" text DEFAULT 'Bank Transfer',
  "vendorName" text,
  receipt jsonb,
  description text,
  "approvalBy" text,
  status text DEFAULT 'Pending',
  "reimbursementStatus" text DEFAULT 'Not Requested',
  "aiExtracted" boolean DEFAULT false,
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "invoiceNumber" text NOT NULL,
  "clientName" text NOT NULL,
  "projectName" text,
  "invoiceDate" text,
  "dueDate" text,
  "billingAddress" text,
  "gstNumber" text,
  items jsonb DEFAULT '[]'::jsonb,
  discount numeric DEFAULT 0,
  "discountType" text DEFAULT 'percent',
  "gstRate" numeric DEFAULT 18,
  subtotal numeric DEFAULT 0,
  "totalAmount" numeric DEFAULT 0,
  "paidAmount" numeric DEFAULT 0,
  "balanceAmount" numeric DEFAULT 0,
  "paymentTerms" text DEFAULT 'Net 30',
  template text DEFAULT 'Modern Enterprise',
  notes text,
  status text DEFAULT 'Draft',
  "aiGenerated" boolean DEFAULT false,
  "requiresApproval" boolean DEFAULT false,
  "reminderSentAt" text,
  "paymentHistory" jsonb DEFAULT '[]'::jsonb,
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "paymentCode" text,
  "receiptNumber" text,
  "clientName" text NOT NULL,
  "invoiceId" text,
  "invoiceNumber" text,
  project text,
  "paymentDate" text,
  amount numeric NOT NULL DEFAULT 0,
  "paymentMethod" text DEFAULT 'UPI',
  "transactionId" text,
  "paymentGateway" text DEFAULT 'Manual',
  "receivedBy" text,
  status text DEFAULT 'Successful',
  remarks text,
  "confirmationSent" boolean DEFAULT false,
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "employeeCode" text,
  "fullName" text NOT NULL,
  photo text,
  email text,
  phone text,
  gender text,
  dob text,
  "joiningDate" text,
  department text,
  designation text,
  "reportingManager" text,
  "employmentType" text DEFAULT 'Full-time',
  salary numeric DEFAULT 0,
  "workLocation" text DEFAULT 'Office',
  address text,
  "emergencyContact" text,
  status text DEFAULT 'Active',
  "performanceScore" numeric DEFAULT 90,
  documents jsonb DEFAULT '[]'::jsonb,
  attendance jsonb DEFAULT '[]'::jsonb,
  leaves jsonb DEFAULT '[]'::jsonb,
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.designations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "designationCode" text,
  name text NOT NULL,
  department text NOT NULL,
  description text,
  "reportingTo" text,
  level text DEFAULT 'Mid-Level',
  status text DEFAULT 'Active',
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  "roleType" text DEFAULT 'Custom',
  permissions jsonb DEFAULT '{}'::jsonb,
  "assignedUsers" jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'Active',
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor text,
  role text,
  module text,
  action text,
  target text,
  details text,
  status text DEFAULT 'Allowed',
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.expenses DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.designations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_logs DISABLE ROW LEVEL SECURITY;

-- 8. Services, Portfolio, Clients, Pipeline Deals & Notification Preferences
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "serviceCode" text,
  name text NOT NULL,
  category text DEFAULT 'Web Development',
  image text,
  "shortDescription" text,
  "detailedDescription" text,
  technologies jsonb DEFAULT '[]'::jsonb,
  "pricingModel" text DEFAULT 'Fixed',
  "startingPrice" numeric DEFAULT 0,
  "estimatedDuration" text,
  features jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'Active',
  featured boolean DEFAULT false,
  inquiries jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.portfolio (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "portfolioCode" text,
  title text NOT NULL,
  "clientName" text,
  category text DEFAULT 'Web',
  thumbnail text,
  gallery jsonb DEFAULT '[]'::jsonb,
  description text,
  "problemStatement" text,
  solution text,
  technologies jsonb DEFAULT '[]'::jsonb,
  "projectUrl" text,
  "githubUrl" text,
  "completionDate" text,
  featured boolean DEFAULT false,
  status text DEFAULT 'Published',
  "seoTitle" text,
  "seoDescription" text,
  "caseStudy" text,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "clientCode" text,
  "clientType" text DEFAULT 'Company',
  name text NOT NULL,
  "companyName" text,
  "contactPerson" text,
  email text,
  phone text,
  "alternatePhone" text,
  website text,
  industry text,
  "gstNumber" text,
  "billingAddress" text,
  location text,
  source text DEFAULT 'Website',
  "assignedEmployee" text,
  status text DEFAULT 'Active',
  notes text,
  rating numeric DEFAULT 5,
  feedback text,
  "servicesPurchased" jsonb DEFAULT '[]'::jsonb,
  "followUpDate" text,
  documents jsonb DEFAULT '[]'::jsonb,
  communications jsonb DEFAULT '[]'::jsonb,
  history jsonb DEFAULT '[]'::jsonb,
  "organizationId" text NOT NULL DEFAULT 'default_org',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS "dealCode" text,
  ADD COLUMN IF NOT EXISTS "leadName" text,
  ADD COLUMN IF NOT EXISTS "clientName" text,
  ADD COLUMN IF NOT EXISTS "serviceName" text,
  ADD COLUMN IF NOT EXISTS "salesOwner" text,
  ADD COLUMN IF NOT EXISTS "expectedClosingDate" text,
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS competitor text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS "nextFollowUp" text,
  ADD COLUMN IF NOT EXISTS "lostReason" text,
  ADD COLUMN IF NOT EXISTS attachments jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS timeline jsonb DEFAULT '[]'::jsonb;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'System',
  ADD COLUMN IF NOT EXISTS priority text DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS "targetPage" text,
  ADD COLUMN IF NOT EXISTS "targetId" text;

ALTER TABLE public.services DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS "name" text,
  ADD COLUMN IF NOT EXISTS "firstName" text,
  ADD COLUMN IF NOT EXISTS "lastName" text,
  ADD COLUMN IF NOT EXISTS "email" text,
  ADD COLUMN IF NOT EXISTS "phone" text,
  ADD COLUMN IF NOT EXISTS "projectType" text,
  ADD COLUMN IF NOT EXISTS "budget" text,
  ADD COLUMN IF NOT EXISTS "message" text,
  ADD COLUMN IF NOT EXISTS "priority" text DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS "documentAvailable" boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS "documentName" text,
  ADD COLUMN IF NOT EXISTS "documentUrl" text,
  ADD COLUMN IF NOT EXISTS "aiAnalysis" jsonb,
  ADD COLUMN IF NOT EXISTS "organizationId" text DEFAULT 'default_org',
  ADD COLUMN IF NOT EXISTS "updatedAt" timestamptz DEFAULT now();

-- 5. Seed the initial user (email: sathishideal11@gmail.com, password: Sathish@123)
INSERT INTO public.users (email, "passwordHash", "firstName", "lastName", role, "isActive", "organizationId")
VALUES (
  'sathishideal11@gmail.com',
  '$2b$10$pukCLMmW1ZkmCRe68EvWyO3RaDJpSzwoIBLZ7bn7t4KCYf.KyUFnK',
  'Sathishkumar',
  'A',
  'ADMIN',
  true,
  'default_org'
)
ON CONFLICT (email) DO UPDATE
SET "passwordHash" = EXCLUDED."passwordHash",
    "isActive" = true,
    "failedLoginAttempts" = 0,
    "lockedUntil" = null,
    "updatedAt" = now();
