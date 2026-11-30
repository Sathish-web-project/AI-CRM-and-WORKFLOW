import { supabase } from '../config/database';

export class WorkRepository {
  // Tasks
  async getTasks() {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    return data;
  }

  async createTask(data: any) {
    const { data: newData, error } = await supabase
      .from('tasks')
      .insert([{ ...data, createdAt: new Date().toISOString() }])
      .select()
      .single();
    if (error) throw error;
    return newData;
  }

  // Meetings
  async getMeetings() {
    const { data, error } = await supabase
      .from('meetings')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    return data;
  }

  async createMeeting(data: any) {
    const { data: newData, error } = await supabase
      .from('meetings')
      .insert([{ ...data, createdAt: new Date().toISOString() }])
      .select()
      .single();
    if (error) throw error;
    return newData;
  }

  // Projects
  async getProjects() {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    return data;
  }

  async createProject(data: any) {
    const { data: newData, error } = await supabase
      .from('projects')
      .insert([{ ...data, createdAt: new Date().toISOString() }])
      .select()
      .single();
    if (error) throw error;
    return newData;
  }

  async updateProjectPhase(id: string, phase: string) {
    const { data, error } = await supabase
      .from('projects')
      .update({ phase })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}

export const workRepository = new WorkRepository();
