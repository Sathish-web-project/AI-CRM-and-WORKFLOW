import { supabase } from '../config/database';

export interface Notification {
  id?: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  organizationId: string;
  createdAt?: Date;
}

export class NotificationRepository {
  async getNotifications(orgId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('organizationId', orgId)
      .order('createdAt', { ascending: false })
      .limit(20);
      
    if (error) throw error;
    return data as Notification[];
  }

  async markAsRead(id: string, orgId: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id)
      .eq('organizationId', orgId);
      
    if (error) throw error;
  }

  async createNotification(data: Notification): Promise<Notification> {
    const payload = { 
      ...data, 
      createdAt: new Date().toISOString() 
    };
    
    const { data: newRecord, error } = await supabase
      .from('notifications')
      .insert([payload])
      .select()
      .single();
      
    if (error) throw error;
    return newRecord as Notification;
  }
}

export const notificationRepository = new NotificationRepository();
