"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.workRepository = exports.WorkRepository = void 0;
const database_1 = require("../config/database");
class WorkRepository {
    // Tasks
    async getTasks() {
        const { data, error } = await database_1.supabase
            .from('tasks')
            .select('*')
            .order('createdAt', { ascending: false });
        if (error)
            throw error;
        return data;
    }
    async createTask(data) {
        const { data: newData, error } = await database_1.supabase
            .from('tasks')
            .insert([{ ...data, createdAt: new Date().toISOString() }])
            .select()
            .single();
        if (error)
            throw error;
        return newData;
    }
    // Meetings
    async getMeetings() {
        const { data, error } = await database_1.supabase
            .from('meetings')
            .select('*')
            .order('createdAt', { ascending: false });
        if (error)
            throw error;
        return data;
    }
    async createMeeting(data) {
        const { data: newData, error } = await database_1.supabase
            .from('meetings')
            .insert([{ ...data, createdAt: new Date().toISOString() }])
            .select()
            .single();
        if (error)
            throw error;
        return newData;
    }
    // Projects
    async getProjects() {
        const { data, error } = await database_1.supabase
            .from('projects')
            .select('*')
            .order('createdAt', { ascending: false });
        if (error)
            throw error;
        return data;
    }
    async createProject(data) {
        const { data: newData, error } = await database_1.supabase
            .from('projects')
            .insert([{ ...data, createdAt: new Date().toISOString() }])
            .select()
            .single();
        if (error)
            throw error;
        return newData;
    }
    async updateProjectPhase(id, phase) {
        const { data, error } = await database_1.supabase
            .from('projects')
            .update({ phase })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
}
exports.WorkRepository = WorkRepository;
exports.workRepository = new WorkRepository();
