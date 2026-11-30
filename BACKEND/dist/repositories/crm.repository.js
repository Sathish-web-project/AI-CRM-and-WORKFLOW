"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crmRepository = exports.CrmRepository = void 0;
const database_1 = require("../config/database");
class CrmRepository {
    // --- LEADS ---
    async getLeads(orgId) {
        const { data, error } = await database_1.supabase
            .from('leads')
            .select('*')
            .eq('organizationId', orgId);
        if (error)
            throw error;
        return data;
    }
    async createLead(data) {
        const { data: newLead, error } = await database_1.supabase
            .from('leads')
            .insert([data])
            .select()
            .single();
        if (error)
            throw error;
        return newLead;
    }
    async updateLead(id, orgId, data) {
        const { error } = await database_1.supabase
            .from('leads')
            .update(data)
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteLead(id, orgId) {
        const { error } = await database_1.supabase
            .from('leads')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    // --- COMPANIES ---
    async getCompanies(orgId) {
        const { data, error } = await database_1.supabase
            .from('companies')
            .select('*')
            .eq('organizationId', orgId);
        if (error)
            throw error;
        return data;
    }
    async createCompany(data) {
        const { data: newCompany, error } = await database_1.supabase
            .from('companies')
            .insert([data])
            .select()
            .single();
        if (error)
            throw error;
        return newCompany;
    }
    async updateCompany(id, orgId, data) {
        const { error } = await database_1.supabase
            .from('companies')
            .update(data)
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteCompany(id, orgId) {
        const { error } = await database_1.supabase
            .from('companies')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    // --- CONTACTS ---
    async getContacts(orgId) {
        const { data, error } = await database_1.supabase
            .from('contacts')
            .select('*')
            .eq('organizationId', orgId);
        if (error)
            throw error;
        return data;
    }
    async createContact(data) {
        const { data: newContact, error } = await database_1.supabase
            .from('contacts')
            .insert([data])
            .select()
            .single();
        if (error)
            throw error;
        return newContact;
    }
    async updateContact(id, orgId, data) {
        const { error } = await database_1.supabase
            .from('contacts')
            .update(data)
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteContact(id, orgId) {
        const { error } = await database_1.supabase
            .from('contacts')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    // --- DEALS ---
    async getDeals(orgId) {
        const { data, error } = await database_1.supabase
            .from('deals')
            .select('*')
            .eq('organizationId', orgId);
        if (error)
            throw error;
        return data;
    }
    async createDeal(data) {
        const { data: newDeal, error } = await database_1.supabase
            .from('deals')
            .insert([data])
            .select()
            .single();
        if (error)
            throw error;
        return newDeal;
    }
    async updateDeal(id, orgId, data) {
        const { error } = await database_1.supabase
            .from('deals')
            .update(data)
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteDeal(id, orgId) {
        const { error } = await database_1.supabase
            .from('deals')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
}
exports.CrmRepository = CrmRepository;
exports.crmRepository = new CrmRepository();
