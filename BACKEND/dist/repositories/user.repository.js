"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRepository = exports.UserRepository = void 0;
exports.readLocalProfiles = readLocalProfiles;
exports.writeLocalProfiles = writeLocalProfiles;
exports.setLocalProfileExtra = setLocalProfileExtra;
exports.deleteLocalProfileExtra = deleteLocalProfileExtra;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const database_1 = require("../config/database");
const LOCAL_DB_DIR = path_1.default.join(process.cwd(), '.local-db');
function readLocalProfiles() {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, 'user_profiles.json');
        if (!fs_1.default.existsSync(filePath))
            return {};
        const parsed = JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
        return parsed && typeof parsed === 'object' ? parsed : {};
    }
    catch {
        return {};
    }
}
function writeLocalProfiles(profiles) {
    try {
        if (!fs_1.default.existsSync(LOCAL_DB_DIR))
            fs_1.default.mkdirSync(LOCAL_DB_DIR, { recursive: true });
        const filePath = path_1.default.join(LOCAL_DB_DIR, 'user_profiles.json');
        fs_1.default.writeFileSync(filePath, JSON.stringify(profiles, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Failed to persist local user profiles:', err);
    }
}
function setLocalProfileExtra(id, patch) {
    const safePatch = { ...patch };
    delete safePatch.password;
    delete safePatch.passwordHash;
    delete safePatch.passwordResetToken;
    const profiles = readLocalProfiles();
    profiles[id] = {
        ...(profiles[id] || {}),
        ...safePatch,
        updatedAt: new Date().toISOString(),
    };
    writeLocalProfiles(profiles);
}
function deleteLocalProfileExtra(id) {
    const profiles = readLocalProfiles();
    if (id in profiles) {
        delete profiles[id];
        writeLocalProfiles(profiles);
    }
}
class UserRepository {
    async findByEmail(email) {
        const normalized = email.trim().toLowerCase();
        const { data, error } = await database_1.supabase
            .from('users')
            .select('*')
            .ilike('email', normalized)
            .limit(1)
            .maybeSingle();
        if (error)
            throw error;
        if (!data)
            return null;
        const extra = readLocalProfiles()[data.id] || {};
        return {
            ...extra,
            ...data,
            phone: data.phone || extra.phone || '',
            timezone: data.timezone || extra.timezone || 'Indian Standard Time (IST)',
            displayRole: extra.displayRole || data.displayRole,
            avatar: data.avatar || extra.avatar || null,
            id: data.id
        };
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
        if (!data)
            return null;
        const extra = readLocalProfiles()[data.id] || {};
        return {
            ...extra,
            ...data,
            phone: data.phone || extra.phone || '',
            timezone: data.timezone || extra.timezone || 'Indian Standard Time (IST)',
            displayRole: extra.displayRole || data.displayRole,
            avatar: data.avatar || extra.avatar || null,
            id: data.id
        };
    }
    async update(id, data) {
        const cleanPayload = {
            ...data,
            updatedAt: new Date().toISOString()
        };
        for (let attempt = 0; attempt < 10; attempt++) {
            const { error } = await database_1.supabase
                .from('users')
                .update(cleanPayload)
                .eq('id', id);
            if (!error)
                break;
            if (error.code === 'PGRST204' && error.message) {
                const match = error.message.match(/Could not find the '([^']+)' column/);
                if (match && match[1] && match[1] in cleanPayload) {
                    delete cleanPayload[match[1]];
                    continue;
                }
            }
            throw error;
        }
        const profiles = readLocalProfiles();
        profiles[id] = {
            ...(profiles[id] || {}),
            ...data,
            updatedAt: new Date().toISOString()
        };
        writeLocalProfiles(profiles);
    }
    async create(user) {
        const cleanPayload = {
            ...user,
            email: String(user.email || '').trim().toLowerCase(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        for (let attempt = 0; attempt < 15; attempt++) {
            const { data, error } = await database_1.supabase
                .from('users')
                .insert([cleanPayload])
                .select()
                .single();
            if (!error)
                return data;
            if (error.code === 'PGRST204' && error.message) {
                const match = error.message.match(/Could not find the '([^']+)' column/);
                if (match && match[1] && match[1] in cleanPayload) {
                    delete cleanPayload[match[1]];
                    continue;
                }
            }
            throw error;
        }
        throw new Error('Failed to create user record in database');
    }
}
exports.UserRepository = UserRepository;
exports.userRepository = new UserRepository();
