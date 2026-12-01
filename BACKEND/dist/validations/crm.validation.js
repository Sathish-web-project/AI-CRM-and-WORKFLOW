"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dealSchema = exports.contactSchema = exports.companySchema = exports.leadSchema = void 0;
const zod_1 = require("zod");
const crm_types_1 = require("../types/crm.types");
exports.leadSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().trim().min(1).optional(),
        firstName: zod_1.z.string().trim().optional(),
        lastName: zod_1.z.string().trim().optional(),
        email: zod_1.z.string().trim().email().optional(),
        phone: zod_1.z.string().optional(),
        company: zod_1.z.string().optional(),
        source: zod_1.z.string().optional(),
        status: zod_1.z.string().optional(),
        score: zod_1.z.coerce.number().min(0).max(100).optional(),
        priority: zod_1.z.enum(['Low', 'Medium', 'High']).optional(),
        notes: zod_1.z.string().optional(),
        assigneeId: zod_1.z.string().optional(),
        type: zod_1.z.string().optional(),
        projectType: zod_1.z.string().optional(),
        message: zod_1.z.string().optional(),
        documentAvailable: zod_1.z.union([zod_1.z.boolean(), zod_1.z.string()]).optional(),
        documentUrl: zod_1.z.string().optional(),
        documentName: zod_1.z.string().optional(),
        organizationId: zod_1.z.string().optional(),
        value: zod_1.z.coerce.number().optional(),
        budget: zod_1.z.string().optional()
    })
});
exports.companySchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1),
        website: zod_1.z.string().url().optional(),
        industry: zod_1.z.string().optional(),
        revenue: zod_1.z.number().min(0).optional()
    })
});
exports.contactSchema = zod_1.z.object({
    body: zod_1.z.object({
        firstName: zod_1.z.string().trim().min(1),
        lastName: zod_1.z.string().trim().optional(),
        email: zod_1.z.string().trim().email(),
        phone: zod_1.z.string().trim().optional(),
        serviceDomain: zod_1.z.string().trim().optional(),
        title: zod_1.z.string().trim().optional(),
        status: zod_1.z.string().trim().optional(),
        companyId: zod_1.z.string().optional()
    })
});
exports.dealSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().min(1),
        value: zod_1.z.number().min(0),
        probability: zod_1.z.number().min(0).max(100).optional().default(0),
        stage: zod_1.z.nativeEnum(crm_types_1.LeadStatus).optional(),
        companyId: zod_1.z.string().optional()
    })
});
