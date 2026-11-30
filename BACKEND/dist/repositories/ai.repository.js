"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiRepository = exports.AIRepository = void 0;
const database_1 = require("../config/database");
class AIRepository {
    async getMessages(orgId) {
        const { data, error } = await database_1.supabase
            .from('aichats')
            .select('*')
            .eq('organizationId', orgId)
            .order('createdAt', { ascending: true });
        if (error)
            throw error;
        return data;
    }
    async saveMessage(data) {
        const payload = {
            ...data,
            createdAt: new Date().toISOString()
        };
        const { data: newRecord, error } = await database_1.supabase
            .from('aichats')
            .insert([payload])
            .select()
            .single();
        if (error)
            throw error;
        return newRecord;
    }
}
exports.AIRepository = AIRepository;
exports.aiRepository = new AIRepository();
