"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationRepository = exports.NotificationRepository = void 0;
const database_1 = require("../config/database");
class NotificationRepository {
    async getNotifications(orgId) {
        const first = await database_1.supabase
            .from('notifications')
            .select('*')
            .eq('organizationId', orgId)
            .order('createdAt', { ascending: false })
            .limit(50);
        if (!first.error)
            return (first.data || []);
        if (first.error.code === '42703') {
            const fallback = await database_1.supabase.from('notifications').select('*').limit(50);
            if (!fallback.error)
                return (fallback.data || []);
        }
        return [];
    }
    async markAsRead(id, orgId, read = true) {
        const { error } = await database_1.supabase
            .from('notifications')
            .update({ read })
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async deleteNotification(id, orgId) {
        const { error } = await database_1.supabase
            .from('notifications')
            .delete()
            .eq('id', id)
            .eq('organizationId', orgId);
        if (error)
            throw error;
    }
    async createNotification(data) {
        const payload = {
            ...data,
            createdAt: new Date().toISOString()
        };
        const { data: newRecord, error } = await database_1.supabase
            .from('notifications')
            .insert([payload])
            .select()
            .single();
        if (error)
            throw error;
        return newRecord;
    }
}
exports.NotificationRepository = NotificationRepository;
exports.notificationRepository = new NotificationRepository();
