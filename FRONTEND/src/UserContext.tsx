import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { getStoredToken } from './utils/api';

export interface NotificationPrefsMap {
  newLead: boolean;
  dealStage: boolean;
  meetingReminder: boolean;
  aiInsights: boolean;
  teamActivity: boolean;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  displayName?: string;
  email: string;
  phone: string;
  username?: string;
  jobTitle?: string;
  department?: string;
  role: string;
  timezone: string;
  language?: string;
  dateFormat?: string;
  timeFormat?: string;
  preferredCurrency?: string;
  defaultLandingPage?: string;
  notificationPrefs?: NotificationPrefsMap;
  avatar: string | null;
}

interface UserContextType {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  saveProfile: (profile: UserProfile) => Promise<UserProfile>;
}

const DEFAULT_NOTIF_PREFS: NotificationPrefsMap = {
  newLead: true,
  dealStage: true,
  meetingReminder: true,
  aiInsights: false,
  teamActivity: false,
};

const DEFAULT_NEUTRAL_PROFILE: UserProfile = {
  firstName: 'User',
  lastName: '',
  displayName: 'User',
  email: '',
  phone: '',
  username: '',
  jobTitle: '',
  department: '',
  role: 'Staff',
  timezone: 'Asia/Kolkata (IST)',
  language: 'English (US)',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12-hour (AM/PM)',
  preferredCurrency: 'INR (₹)',
  defaultLandingPage: 'dashboard',
  notificationPrefs: DEFAULT_NOTIF_PREFS,
  avatar: null,
};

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
  const firstName = raw?.firstName || 'User';
  const lastName = raw?.lastName ?? '';
  return {
    firstName,
    lastName,
    displayName: raw?.displayName || `${firstName} ${lastName}`.trim(),
    email: raw?.email || '',
    phone: raw?.phone || '',
    username: raw?.username || (raw?.email ? String(raw.email).split('@')[0] : ''),
    jobTitle: raw?.jobTitle || raw?.designation || '',
    department: raw?.department || '',
    role: raw?.role || 'Staff',
    timezone: raw?.timezone || 'Asia/Kolkata (IST)',
    language: raw?.language || 'English (US)',
    dateFormat: raw?.dateFormat || 'DD/MM/YYYY',
    timeFormat: raw?.timeFormat || '12-hour (AM/PM)',
    preferredCurrency: raw?.preferredCurrency || 'INR (₹)',
    defaultLandingPage: raw?.defaultLandingPage || 'dashboard',
    notificationPrefs: { ...DEFAULT_NOTIF_PREFS, ...(raw?.notificationPrefs || {}) },
    avatar: resolveAvatarUrl(raw?.avatar || null),
  };
}

function loadInitialProfile(): UserProfile {
  const token = getStoredToken('accessToken');
  if (!token) return DEFAULT_NEUTRAL_PROFILE;
  const saved = localStorage.getItem('nexus_user_profile') || sessionStorage.getItem('nexus_user_profile');
  if (saved) {
    try {
      return normalizeProfile(JSON.parse(saved));
    } catch {
      return DEFAULT_NEUTRAL_PROFILE;
    }
  }
  const userStr = getStoredToken('user');
  if (userStr) {
    try {
      return normalizeProfile(JSON.parse(userStr));
    } catch {
      return DEFAULT_NEUTRAL_PROFILE;
    }
  }
  return DEFAULT_NEUTRAL_PROFILE;
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile>(loadInitialProfile);

  const setProfile = useCallback((newProfile: UserProfile) => {
    const normalized = normalizeProfile(newProfile);
    setProfileState(normalized);
    const storage = sessionStorage.getItem('accessToken') ? sessionStorage : localStorage;
    storage.setItem('nexus_user_profile', JSON.stringify(normalized));
  }, []);

  const syncFromBackend = useCallback(() => {
    const token = getStoredToken('accessToken');
    if (!token) {
      setProfileState(DEFAULT_NEUTRAL_PROFILE);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setProfile(res.data.data);
        }
      })
      .catch(() => {
        /* keep current session profile if temporarily unreachable */
      });
  }, [setProfile]);

  useEffect(() => {
    syncFromBackend();

    const onLogin = () => {
      setProfileState(loadInitialProfile());
      syncFromBackend();
    };
    const onLogout = () => {
      setProfileState(DEFAULT_NEUTRAL_PROFILE);
    };

    window.addEventListener('auth:login', onLogin);
    window.addEventListener('auth:logout', onLogout);
    return () => {
      window.removeEventListener('auth:login', onLogin);
      window.removeEventListener('auth:logout', onLogout);
    };
  }, [syncFromBackend]);

  const saveProfile = async (updatedProfile: UserProfile): Promise<UserProfile> => {
    const res = await api.put('/auth/me', updatedProfile);
    const saved = normalizeProfile(res.data?.data || updatedProfile);
    setProfile(saved);
    try {
      const storage = sessionStorage.getItem('accessToken') ? sessionStorage : localStorage;
      const existingUser = JSON.parse(storage.getItem('user') || '{}');
      storage.setItem('user', JSON.stringify({ ...existingUser, ...saved }));
    } catch {
      /* ignore */
    }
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
