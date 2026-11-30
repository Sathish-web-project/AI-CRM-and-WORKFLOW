import { supabase } from '../config/database';
import { User, Role } from '../types/auth.types';

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.trim().toLowerCase())
      .limit(1)
      .maybeSingle();
      
    if (error) throw error;
    return data as User | null;
  }

  async findById(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .limit(1)
      .maybeSingle();
      
    if (error) throw error;
    return data as User | null;
  }

  async update(id: string, data: Partial<User>): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({ ...data, updatedAt: new Date().toISOString() })
      .eq('id', id);
      
    if (error) throw error;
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
