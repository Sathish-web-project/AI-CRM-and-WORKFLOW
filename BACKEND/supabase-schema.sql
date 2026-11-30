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
