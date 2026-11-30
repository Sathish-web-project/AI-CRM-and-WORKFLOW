"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.automationRepository = exports.AutomationRepository = void 0;
const database_1 = require("../config/database");
class AutomationRepository {
    async getAutomations(orgId) {
        const { data, error } = await database_1.supabase
            .from('automations')
            .select('*')
            .eq('organizationId', orgId)
            .order('createdAt', { ascending: false });
        if (error)
            throw error;
        return data;
    }
    async createAutomation(data) {
        const now = new Date().toISOString();
        const payload = {
            ...data,
            createdAt: now,
            updatedAt: now,
            runs: data.runs || 0,
            success: data.success || 100
        };
        const { data: newRecord, error } = await database_1.supabase
            .from('automations')
            .insert([payload])
            .select()
            .single();
        if (error)
            throw error;
        return newRecord;
    }
}
exports.AutomationRepository = AutomationRepository;
exports.automationRepository = new AutomationRepository();
