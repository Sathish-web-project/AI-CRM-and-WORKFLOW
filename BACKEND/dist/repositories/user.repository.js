"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRepository = exports.UserRepository = void 0;
const database_1 = require("../config/database");
class UserRepository {
    async findByEmail(email) {
        const { data, error } = await database_1.supabase
            .from('users')
            .select('*')
            .eq('email', email.trim().toLowerCase())
            .limit(1)
            .maybeSingle();
        if (error)
            throw error;
        return data;
    }
    async findById(id) {
        const { data, error } = await database_1.supabase
            .from('users')
            .select('*')
            .eq('id', id)
            .limit(1)
            .maybeSingle();
        if (error)
            throw error;
        return data;
    }
    async update(id, data) {
        const { error } = await database_1.supabase
            .from('users')
            .update({ ...data, updatedAt: new Date().toISOString() })
            .eq('id', id);
        if (error)
            throw error;
    }
    async create(user) {
        const newUser = {
            ...user,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const { data, error } = await database_1.supabase
            .from('users')
            .insert([newUser])
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
}
exports.UserRepository = UserRepository;
exports.userRepository = new UserRepository();
