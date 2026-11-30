import React, { createContext, useContext, useState } from 'react';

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
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('nexus_user_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved profile', e);
      }
    }
    return {
      firstName: 'Sathishkumar',
      lastName: 'A',
      email: 'sathish.project11@gmail.com',
      phone: '+91 86673 86460',
      role: 'Admin',
      timezone: 'Indian Standard Time (IST)',
      avatar: null
    };
  });

  const setProfile = (newProfile: UserProfile) => {
    setProfileState(newProfile);
    localStorage.setItem('nexus_user_profile', JSON.stringify(newProfile));
  };

  return (
    <UserContext.Provider value={{ profile, setProfile }}>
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
