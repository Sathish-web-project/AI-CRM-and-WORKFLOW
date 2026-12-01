"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiRepository = exports.AIRepository = void 0;
const enterprise_repository_1 = require("./enterprise.repository");
class AIRepository {
    async getMessages(orgId) {
        const rows = await enterprise_repository_1.enterpriseRepository.list('aichats');
        return (rows || [])
            .filter((r) => !r.organizationId || r.organizationId === orgId)
            .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
    }
    async saveMessage(data) {
        return enterprise_repository_1.enterpriseRepository.insert('aichats', data);
    }
}
exports.AIRepository = AIRepository;
exports.aiRepository = new AIRepository();
