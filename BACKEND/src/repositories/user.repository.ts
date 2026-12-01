import fs from 'fs';
import path from 'path';
import { supabase } from '../config/database';
import { User, Role } from '../types/auth.types';

const LOCAL_DB_DIR = path.join(process.cwd(), '.local-db');

function readLocalProfiles(): Record<string, any> {
  try {
    if (!fs.existsSync(LOCAL_DB_DIR)) fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    const filePath = path.join(LOCAL_DB_DIR, 'user_profiles.json');
    if (!fs.existsSync(filePath)) return {};
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalProfiles(profiles: Record<string, any>) {
  try {
    if (!fs.existsSync(LOCAL_DB_DIR)) fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    const filePath = path.join(LOCAL_DB_DIR, 'user_profiles.json');
    fs.writeFileSync(filePath, JSON.stringify(profiles, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist local user profiles:', err);
  }
}

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.trim().toLowerCase())
      .limit(1)
      .maybeSingle();
      
    if (error) throw error;
    if (!data) return null;
    const extra = readLocalProfiles()[data.id] || {};
    return { ...data, ...extra, id: data.id } as User;
  }

  async findById(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .limit(1)
      .maybeSingle();
      
    if (error) throw error;
    if (!data) return null;
    const extra = readLocalProfiles()[data.id] || {};
    return { ...data, ...extra, id: data.id } as User;
  }

  async update(id: string, data: Partial<User> & Record<string, any>): Promise<void> {
    const cleanPayload: Record<string, any> = {
      ...data,
      updatedAt: new Date().toISOString()
    };

    for (let attempt = 0; attempt < 10; attempt++) {
      const { error } = await supabase
        .from('users')
        .update(cleanPayload)
        .eq('id', id);
      if (!error) break;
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

  async create(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const newUser = {
      ...user,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const { data, error } = await supabase
      .from('users')
      .insert([newUser])
      .select()
      .single();
      
    if (error) throw error;
    return data as User;
  }
}

export const userRepository = new UserRepository();
