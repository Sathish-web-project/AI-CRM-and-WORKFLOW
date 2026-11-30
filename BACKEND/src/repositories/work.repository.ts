import { supabase } from '../config/database';

export class WorkRepository {
  private async safeInsert(table: string, payload: Record<string, any>) {
    const cleanPayload = { ...payload };
    for (let attempt = 0; attempt < 25; attempt++) {
      const { data: newData, error } = await supabase
        .from(table)
        .insert([cleanPayload])
        .select()
        .single();
      if (!error) return { ...payload, ...newData };
      // Handle missing extended column gracefully (PGRST204)
      if (error.code === 'PGRST204' && error.message) {
        const match = error.message.match(/Could not find the '([^']+)' column/);
        if (match && match[1] && match[1] in cleanPayload) {
          delete cleanPayload[match[1]];
          continue;
        }
      }
      throw error;
    }
    throw new Error(`Failed to insert into ${table}`);
  }

  private async safeUpdate(table: string, id: string, payload: Record<string, any>) {
    const cleanPayload = { ...payload };
    for (let attempt = 0; attempt < 25; attempt++) {
      const { data: updatedData, error } = await supabase
        .from(table)
        .update(cleanPayload)
        .eq('id', id)
        .select()
        .single();
      if (!error) return { ...payload, ...updatedData };
      if (error.code === 'PGRST204' && error.message) {
        const match = error.message.match(/Could not find the '([^']+)' column/);
        if (match && match[1] && match[1] in cleanPayload) {
          delete cleanPayload[match[1]];
          continue;
        }
      }
      throw error;
    }
    throw new Error(`Failed to update ${table}`);
  }

  // Tasks
  private computeIsOverdue(task: any): boolean {
    const status = String(task.status || 'To Do');
    if (status === 'Completed' || status.toLowerCase() === 'completed') return false;
    if (!task.dueDate) return false;
    const dueStr = typeof task.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
      ? `${task.dueDate}T23:59:59`
      : task.dueDate;
    const due = new Date(dueStr);
    if (Number.isNaN(due.getTime())) return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return due < todayStart;
  }

  async getTasks() {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    return (data || []).map((t: any) => ({
      ...t,
      isOverdue: this.computeIsOverdue(t)
    }));
  }

  async getTaskById(id: string) {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data ? { ...data, isOverdue: this.computeIsOverdue(data) } : null;
  }

  async createTask(data: any) {
    const now = new Date().toISOString();
    const isOverdue = this.computeIsOverdue(data);
    const initialHistory = Array.isArray(data.history) && data.history.length > 0
      ? data.history
      : [{ action: 'Task created', details: `Status: ${data.status || 'To Do'} • Priority: ${data.priority || 'Medium'}`, timestamp: now }];
    const saved = await this.safeInsert('tasks', {
      ...data,
      isOverdue,
      history: initialHistory,
      createdAt: now,
      updatedAt: now
    });
    return { ...saved, isOverdue };
  }

  async updateTask(id: string, data: any) {
    const existing = await this.getTaskById(id);
    const merged = { ...(existing || {}), ...data };
    const isOverdue = this.computeIsOverdue(merged);
    const updated = await this.safeUpdate('tasks', id, {
      ...data,
      isOverdue,
      updatedAt: new Date().toISOString()
    });
    return { ...updated, isOverdue };
  }

  async deleteTask(id: string) {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);
    if (error) throw error;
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

  async getMeetingById(id: string) {
    const { data, error } = await supabase
      .from('meetings')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async createMeeting(data: any) {
    const now = new Date().toISOString();
    const initialHistory = Array.isArray(data.history) && data.history.length > 0
      ? data.history
      : [{ action: 'Meeting scheduled', details: `Status: ${data.status || 'Scheduled'}`, timestamp: now }];
    return this.safeInsert('meetings', {
      ...data,
      history: initialHistory,
      createdAt: now,
      updatedAt: now
    });
  }

  async updateMeeting(id: string, data: any) {
    return this.safeUpdate('meetings', id, {
      ...data,
      updatedAt: new Date().toISOString()
    });
  }

  async deleteMeeting(id: string) {
    const { error } = await supabase
      .from('meetings')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  // Projects
  private computeProjectDelayed(project: any): boolean {
    const status = String(project.status || 'Active');
    if (status === 'Completed' || status === 'Cancelled') return false;
    if (status === 'Delayed') return true;
    const deadline = project.dueDate || project.deadline;
    if (!deadline) return false;
    const dueStr = typeof deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(deadline)
      ? `${deadline}T23:59:59`
      : deadline;
    const due = new Date(dueStr);
    if (Number.isNaN(due.getTime())) return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return due < todayStart;
  }

  async getProjects() {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    return (data || []).map((p: any) => ({
      ...p,
      isDelayed: this.computeProjectDelayed(p)
    }));
  }

  async getProjectById(id: string) {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data ? { ...data, isDelayed: this.computeProjectDelayed(data) } : null;
  }

  async createProject(data: any) {
    const now = new Date().toISOString();
    const projectCode = data.projectCode || `PRJ-${Math.floor(1000 + Math.random() * 9000)}`;
    const isDelayed = this.computeProjectDelayed(data);
    const initialHistory = Array.isArray(data.history) && data.history.length > 0
      ? data.history
      : [{
          id: `hist-${Date.now()}`,
          action: 'Project Created',
          details: `Status: ${data.status || 'Active'} • Manager: ${data.projectManager || 'Admin'}`,
          actor: data.actor || data.projectManager || 'Admin',
          timestamp: now
        }];
    const saved = await this.safeInsert('projects', {
      ...data,
      projectCode,
      history: initialHistory,
      createdAt: now,
      updatedAt: now
    });
    return { ...saved, projectCode, isDelayed };
  }

  async updateProject(id: string, data: any) {
    const existing = await this.getProjectById(id);
    const merged = { ...(existing || {}), ...data };
    const isDelayed = this.computeProjectDelayed(merged);
    const updated = await this.safeUpdate('projects', id, {
      ...data,
      updatedAt: new Date().toISOString()
    });
    return { ...updated, isDelayed };
  }

  async deleteProject(id: string) {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  async updateProjectPhase(id: string, phase: string) {
    return this.safeUpdate('projects', id, {
      phase,
      updatedAt: new Date().toISOString()
    });
  }
}

export const workRepository = new WorkRepository();
