import { z } from 'zod';
import { LeadStatus } from '../types/crm.types';

export const leadSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    company: z.string().optional(),
    source: z.string().optional(),
    status: z.string().optional(),
    score: z.coerce.number().min(0).max(100).optional(),
    priority: z.enum(['Low', 'Medium', 'High']).optional(),
    notes: z.string().optional(),
    assigneeId: z.string().optional(),
    type: z.string().optional(),
    projectType: z.string().optional(),
    message: z.string().optional(),
    documentAvailable: z.union([z.boolean(), z.string()]).optional(),
    documentUrl: z.string().optional(),
    documentName: z.string().optional(),
    organizationId: z.string().optional(),
    value: z.coerce.number().optional(),
    budget: z.string().optional()
  })
});

export const companySchema = z.object({
  body: z.object({
    name: z.string().min(1),
    website: z.string().url().optional(),
    industry: z.string().optional(),
    revenue: z.number().min(0).optional()
  })
});

export const contactSchema = z.object({
  body: z.object({
    firstName: z.string().min(1),
    lastName: z.string().optional(),
    email: z.string().email(),
    phone: z.string().optional(),
    companyId: z.string().optional()
  })
});

export const dealSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    value: z.number().min(0),
    probability: z.number().min(0).max(100).optional().default(0),
    stage: z.nativeEnum(LeadStatus).optional(),
    companyId: z.string().optional()
  })
});
