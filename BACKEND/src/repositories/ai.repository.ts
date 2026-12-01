import { enterpriseRepository } from './enterprise.repository';

export interface AIChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  time: string;
  organizationId: string;
  createdAt?: Date;
}

export class AIRepository {
  async getMessages(orgId: string): Promise<AIChatMessage[]> {
    const rows = await enterpriseRepository.list('aichats');
    return (rows || [])
      .filter((r: any) => !r.organizationId || r.organizationId === orgId)
      .sort((a: any, b: any) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
  }

  async saveMessage(data: AIChatMessage): Promise<AIChatMessage> {
    return enterpriseRepository.insert('aichats', data);
  }
}

export const aiRepository = new AIRepository();
