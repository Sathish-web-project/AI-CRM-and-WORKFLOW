import React, { createContext, useContext, useState, useEffect } from 'react';
import api from './utils/api';

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  timezone: string;
  avatar: string | null;
}

interface UserContextType {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  saveProfile: (profile: UserProfile) => Promise<UserProfile>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

function resolveAvatarUrl(avatar?: string | null): string | null {
  if (!avatar) return null;
  if (avatar.startsWith('http://') || avatar.startsWith('https://') || avatar.startsWith('data:')) {
    return avatar;
  }
  if (avatar.startsWith('/uploads/')) {
    return `http://localhost:5001${avatar}`;
  }
  return avatar;
}

function normalizeProfile(raw: any): UserProfile {
  return {
    firstName: raw?.firstName || 'Sathishkumar',
    lastName: raw?.lastName ?? 'A',
    email: raw?.email || '',
    phone: raw?.phone || '',
    role: raw?.role || 'Super Admin',
    timezone: raw?.timezone || 'Indian Standard Time (IST)',
    avatar: resolveAvatarUrl(raw?.avatar || null),
  };
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('nexus_user_profile');
    if (saved) {
      try {
        return normalizeProfile(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved profile', e);
      }
    }
    return {
      firstName: 'Sathishkumar',
      lastName: 'A',
      email: 'sathishideal11@gmail.com',
      phone: '',
      role: 'Super Admin',
      timezone: 'Indian Standard Time (IST)',
      avatar: null
    };
  });

  const setProfile = (newProfile: UserProfile) => {
    const normalized = normalizeProfile(newProfile);
    setProfileState(normalized);
    localStorage.setItem('nexus_user_profile', JSON.stringify(normalized));
  };

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    api.get('/auth/me')
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setProfile(res.data.data);
        }
      })
      .catch(() => { /* keep cached profile if offline */ });
  }, []);

  const saveProfile = async (updatedProfile: UserProfile): Promise<UserProfile> => {
    const res = await api.put('/auth/me', updatedProfile);
    const saved = normalizeProfile(res.data?.data || updatedProfile);
    setProfile(saved);
    try {
      const existingUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...existingUser, ...saved }));
    } catch { /* ignore */ }
    return saved;
  };

  return (
    <UserContext.Provider value={{ profile, setProfile, saveProfile }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
