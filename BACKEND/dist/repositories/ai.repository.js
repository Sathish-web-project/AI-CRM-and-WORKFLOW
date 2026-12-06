"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiRepository = exports.AIRepository = void 0;
const enterprise_repository_1 = require("./enterprise.repository");
class AIRepository {
    async getConversations(orgId, userId) {
        const convs = await enterprise_repository_1.enterpriseRepository.list('aiconversations', 'updatedAt');
        const scoped = (convs || []).filter((c) => (!c.organizationId || c.organizationId === orgId) &&
            (!userId || !c.userId || c.userId === userId));
        if (scoped.length === 0) {
            const legacyMsgs = await this.getMessages(orgId);
            if (legacyMsgs.length > 0) {
                const last = legacyMsgs[legacyMsgs.length - 1];
                const created = await this.createConversation({
                    id: `legacy-${orgId}`,
                    title: 'General CRM Workspace',
                    category: 'Business Intelligence',
                    pinned: false,
                    organizationId: orgId,
                    userId,
                    lastMessage: String(last.content || '').slice(0, 100)
                });
                // Tag legacy messages that had no conversationId so switching stays consistent
                await Promise.all(legacyMsgs
                    .filter((m) => !m.conversationId && m.id)
                    .map((m) => enterprise_repository_1.enterpriseRepository.update('aichats', String(m.id), { conversationId: created.id })));
                return [created];
            }
        }
        return scoped.sort((a, b) => {
            if (Boolean(b.pinned) !== Boolean(a.pinned))
                return b.pinned ? 1 : -1;
            return new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime();
        });
    }
    async createConversation(data) {
        const now = new Date().toISOString();
        return enterprise_repository_1.enterpriseRepository.insert('aiconversations', {
            title: data.title || 'New Conversation',
            category: data.category || 'Business Intelligence',
            pinned: Boolean(data.pinned),
            organizationId: data.organizationId,
            userId: data.userId || '',
            lastMessage: data.lastMessage || '',
            createdAt: data.createdAt || now,
            updatedAt: data.updatedAt || now,
            ...(data.id ? { id: data.id } : {})
        });
    }
    async updateConversation(id, orgId, patch) {
        const existing = await enterprise_repository_1.enterpriseRepository.getById('aiconversations', id);
        if (!existing || (existing.organizationId && existing.organizationId !== orgId)) {
            return null;
        }
        return enterprise_repository_1.enterpriseRepository.update('aiconversations', id, {
            ...patch,
            updatedAt: new Date().toISOString()
        });
    }
    async deleteConversation(id, orgId) {
        const existing = await enterprise_repository_1.enterpriseRepository.getById('aiconversations', id);
        if (!existing || (existing.organizationId && existing.organizationId !== orgId)) {
            return false;
        }
        await this.clearConversationMessages(id, orgId);
        await enterprise_repository_1.enterpriseRepository.remove('aiconversations', id);
        return true;
    }
    async clearConversationMessages(conversationId, orgId) {
        const rows = await enterprise_repository_1.enterpriseRepository.list('aichats');
        const targets = (rows || []).filter((r) => (!r.organizationId || r.organizationId === orgId) &&
            String(r.conversationId || '') === String(conversationId));
        await Promise.all(targets.filter((t) => t.id).map((t) => enterprise_repository_1.enterpriseRepository.remove('aichats', String(t.id))));
        await this.updateConversation(conversationId, orgId, { lastMessage: '' });
    }
    async getMessages(orgId, conversationId) {
        const rows = await enterprise_repository_1.enterpriseRepository.list('aichats');
        return (rows || [])
            .filter((r) => {
            if (r.organizationId && r.organizationId !== orgId)
                return false;
            if (conversationId) {
                return String(r.conversationId || '') === String(conversationId);
            }
            return true;
        })
            .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
    }
    async saveMessage(data) {
        const saved = await enterprise_repository_1.enterpriseRepository.insert('aichats', data);
        if (data.conversationId) {
            await enterprise_repository_1.enterpriseRepository.update('aiconversations', data.conversationId, {
                lastMessage: String(data.content || '').replace(/[#*_`]/g, '').slice(0, 120),
                updatedAt: new Date().toISOString()
            });
        }
        return saved;
    }
    async updateMessage(id, orgId, patch) {
        const existing = await enterprise_repository_1.enterpriseRepository.getById('aichats', id);
        if (!existing || (existing.organizationId && existing.organizationId !== orgId)) {
            return null;
        }
        return enterprise_repository_1.enterpriseRepository.update('aichats', id, patch);
    }
}
exports.AIRepository = AIRepository;
exports.aiRepository = new AIRepository();
