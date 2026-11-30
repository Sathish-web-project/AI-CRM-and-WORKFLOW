import { supabase } from '../config/database';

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
    const { data, error } = await supabase
      .from('aichats')
      .select('*')
      .eq('organizationId', orgId)
      .order('createdAt', { ascending: true });
      
    if (error) throw error;
    return data as AIChatMessage[];
  }

  async saveMessage(data: AIChatMessage): Promise<AIChatMessage> {
    const payload = { 
      ...data, 
      createdAt: new Date().toISOString() 
    };
    
    const { data: newRecord, error } = await supabase
      .from('aichats')
      .insert([payload])
      .select()
      .single();
      
    if (error) throw error;
    return newRecord as AIChatMessage;
  }
}

export const aiRepository = new AIRepository();
