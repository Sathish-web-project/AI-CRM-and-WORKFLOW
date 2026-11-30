"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.crmController = exports.CrmController = void 0;
const crm_service_1 = require("../services/crm.service");
const database_1 = require("../config/database");
const ai_service_1 = require("../services/ai.service");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
class CrmController {
    // Generic handler creator to reduce boilerplate
    static handleGet(method) {
        return async (req, res, next) => {
            try {
                const orgId = req.user.organizationId;
                const result = await crm_service_1.crmService[method](orgId);
                res.status(200).json({ success: true, data: result });
            }
            catch (error) {
                next(error);
            }
        };
    }
    static handleCreate(method) {
        return async (req, res, next) => {
            try {
                const orgId = req.user.organizationId;
                const result = await crm_service_1.crmService[method](orgId, req.body);
                res.status(201).json({ success: true, data: result });
            }
            catch (error) {
                next(error);
            }
        };
    }
    static handleUpdate(method) {
        return async (req, res, next) => {
            try {
                const orgId = req.user.organizationId;
                const id = req.params.id;
                await crm_service_1.crmService[method](id, orgId, req.body);
                res.status(200).json({ success: true, message: 'Updated successfully' });
            }
            catch (error) {
                next(error);
            }
        };
    }
    static handleDelete(method) {
        return async (req, res, next) => {
            try {
                const orgId = req.user.organizationId;
                const id = req.params.id;
                await crm_service_1.crmService[method](id, orgId);
                res.status(200).json({ success: true, message: 'Deleted successfully' });
            }
            catch (error) {
                next(error);
            }
        };
    }
    // Bind handlers
    getLeads = CrmController.handleGet('getLeads');
    createLead = async (req, res, next) => {
        try {
            const orgId = req.user.organizationId;
            const leadData = { ...req.body };
            if (leadData.score !== undefined)
                leadData.score = Number(leadData.score);
            if (leadData.value !== undefined)
                leadData.value = Number(leadData.value);
            if (req.file) {
                leadData.documentAvailable = true;
                leadData.documentName = req.file.originalname;
                leadData.documentUrl = `/uploads/${req.file.filename}`;
            }
            const result = await crm_service_1.crmService.createLead(orgId, leadData);
            res.status(201).json({ success: true, data: result });
        }
        catch (error) {
            next(error);
        }
    };
    // Public method for website lead submission
    createLeadPublic = async (orgId, data) => {
        return await crm_service_1.crmService.createLead(orgId, data);
    };
    updateLead = async (req, res, next) => {
        try {
            const orgId = req.user.organizationId;
            const id = String(req.params.id);
            const leadData = { ...req.body };
            if (leadData.score !== undefined)
                leadData.score = Number(leadData.score);
            if (leadData.value !== undefined)
                leadData.value = Number(leadData.value);
            if (req.file) {
                leadData.documentAvailable = true;
                leadData.documentName = req.file.originalname;
                leadData.documentUrl = `/uploads/${req.file.filename}`;
            }
            await crm_service_1.crmService.updateLead(id, orgId, leadData);
            res.status(200).json({ success: true, message: 'Updated successfully' });
        }
        catch (error) {
            next(error);
        }
    };
    deleteLead = CrmController.handleDelete('deleteLead');
    uploadLeadDocument = async (req, res, next) => {
        try {
            const orgId = req.user.organizationId;
            const id = String(req.params.id);
            if (!req.file) {
                return res.status(400).json({ success: false, message: 'No document uploaded' });
            }
            const updateData = {
                documentAvailable: true,
                documentName: req.file.originalname,
                documentUrl: `/uploads/${req.file.filename}`
            };
            const { data: updatedLead, error } = await database_1.supabase
                .from('leads')
                .update(updateData)
                .eq('id', id)
                .eq('organizationId', orgId)
                .select()
                .single();
            if (error)
                throw error;
            res.status(200).json({ success: true, data: updatedLead, message: 'Document uploaded successfully' });
        }
        catch (error) {
            next(error);
        }
    };
    analyzeLeadDocument = async (req, res, next) => {
        try {
            const orgId = req.user.organizationId;
            const id = String(req.params.id);
            const { data: lead, error: fetchError } = await database_1.supabase
                .from('leads')
                .select('*')
                .eq('id', id)
                .eq('organizationId', orgId)
                .maybeSingle();
            if (fetchError)
                throw fetchError;
            if (!lead)
                return res.status(404).json({ success: false, message: 'Lead not found' });
            if (!lead.documentUrl)
                return res.status(400).json({ success: false, message: 'No document attached to this lead' });
            const relativeDocPath = String(lead.documentUrl).replace(/^\/+/, '');
            const localPath = path_1.default.join(process.cwd(), 'public', relativeDocPath);
            if (!fs_1.default.existsSync(localPath)) {
                return res.status(404).json({ success: false, message: 'Document file not found on server' });
            }
            const analysis = await ai_service_1.aiService.analyzeDocument(localPath);
            // Update lead in DB
            const updateData = { aiAnalysis: analysis };
            if (analysis.leadIntent?.score)
                updateData.score = analysis.leadIntent.score;
            else if (analysis.score)
                updateData.score = analysis.score;
            if (analysis.leadIntent?.value)
                updateData.priority = analysis.leadIntent.value;
            else if (analysis.priority)
                updateData.priority = analysis.priority;
            const { data: updatedLead, error: updateError } = await database_1.supabase
                .from('leads')
                .update(updateData)
                .eq('id', id)
                .eq('organizationId', orgId)
                .select()
                .single();
            if (updateError)
                throw updateError;
            res.status(200).json({ success: true, data: updatedLead || { ...lead, ...updateData } });
        }
        catch (error) {
            next(error);
        }
    };
    getCompanies = CrmController.handleGet('getCompanies');
    createCompany = CrmController.handleCreate('createCompany');
    updateCompany = CrmController.handleUpdate('updateCompany');
    deleteCompany = CrmController.handleDelete('deleteCompany');
    getContacts = CrmController.handleGet('getContacts');
    createContact = CrmController.handleCreate('createContact');
    updateContact = CrmController.handleUpdate('updateContact');
    deleteContact = CrmController.handleDelete('deleteContact');
    getDeals = CrmController.handleGet('getDeals');
    createDeal = CrmController.handleCreate('createDeal');
    updateDeal = CrmController.handleUpdate('updateDeal');
    deleteDeal = CrmController.handleDelete('deleteDeal');
    getDashboard = CrmController.handleGet('getDashboard');
    getReports = CrmController.handleGet('getReports');
}
exports.CrmController = CrmController;
exports.crmController = new CrmController();
