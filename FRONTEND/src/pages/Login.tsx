import React, { useState } from 'react';

interface LoginProps {
  onLogin: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
}

export default function Login({ onLogin, darkMode, onToggleDark }: LoginProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (mode === 'register' && !fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      const endpoint = mode === 'register'
        ? 'http://localhost:5001/api/v1/auth/register'
        : 'http://localhost:5001/api/v1/auth/login';
      const payload = mode === 'register'
        ? { name: fullName.trim(), email: trimmedEmail, password }
        : { email: trimmedEmail, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success && data.data?.accessToken) {
        localStorage.setItem('accessToken', data.data.accessToken);
        if (data.data.refreshToken) {
          localStorage.setItem('refreshToken', data.data.refreshToken);
        }
        if (data.data.user) {
          const rawAvatar = data.data.user.avatar || null;
          const avatarUrl = rawAvatar && rawAvatar.startsWith('/uploads/') ? `http://localhost:5001${rawAvatar}` : rawAvatar;
          localStorage.setItem('user', JSON.stringify(data.data.user));
          localStorage.setItem('nexus_user_profile', JSON.stringify({
            firstName: data.data.user.firstName || 'User',
            lastName: data.data.user.lastName || '',
            email: data.data.user.email,
            phone: data.data.user.phone || '',
            role: data.data.user.role || 'ADMIN',
            timezone: data.data.user.timezone || 'Indian Standard Time (IST)',
            avatar: avatarUrl,
          }));
        }
        onLogin();
      } else {
        setErrorMsg(data.message || 'Authentication failed. Please check your credentials.');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      setErrorMsg('Unable to reach authentication server. Make sure the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const bgStyle = {
    background: darkMode 
      ? 'radial-gradient(circle at 15% 50%, rgba(79, 70, 229, 0.15), transparent 25%), radial-gradient(circle at 85% 30%, rgba(6, 182, 212, 0.15), transparent 25%), #0F172A'
      : 'radial-gradient(circle at 15% 50%, rgba(79, 70, 229, 0.08), transparent 25%), radial-gradient(circle at 85% 30%, rgba(6, 182, 212, 0.08), transparent 25%), var(--border-color)',
    backgroundImage: darkMode
      ? `radial-gradient(circle at 15% 50%, rgba(79, 70, 229, 0.15), transparent 25%), radial-gradient(circle at 85% 30%, rgba(6, 182, 212, 0.15), transparent 25%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px), #0F172A`
      : `radial-gradient(circle at 15% 50%, rgba(79, 70, 229, 0.08), transparent 25%), radial-gradient(circle at 85% 30%, rgba(6, 182, 212, 0.08), transparent 25%), linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px), var(--border-color)`,
    backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
  };

  return (
    <div
      style={{
        ...bgStyle,
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        color: 'var(--text-primary)',
        fontFamily: "'Inter', sans-serif",
        position: 'relative',
        overflow: 'hidden',
      }}
      className={`fade-in ${darkMode ? 'dark' : ''}`}
    >
      {/* Floating Elements */}
      <div 
        style={{
          position: 'absolute',
          top: '20%',
          left: '10%',
          width: '300px',
          height: '300px',
          background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
          borderRadius: '50%',
          filter: 'blur(100px)',
          opacity: darkMode ? 0.3 : 0.15,
          zIndex: 0,
          animation: 'pulse-glow 10s ease-in-out infinite alternate'
        }}
      />
      <div 
        style={{
          position: 'absolute',
          bottom: '10%',
          right: '15%',
          width: '250px',
          height: '250px',
          background: 'linear-gradient(135deg, #06B6D4, #4F46E5)',
          borderRadius: '50%',
          filter: 'blur(100px)',
          opacity: darkMode ? 0.2 : 0.1,
          zIndex: 0,
          animation: 'pulse-glow 8s ease-in-out infinite alternate-reverse'
        }}
      />

      {/* Theme Toggle */}
      <button
        onClick={onToggleDark}
        style={{
          position: 'absolute',
          top: '24px',
          right: '24px',
          background: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
          border: 'none',
          borderRadius: '50%',
          width: '40px',
          height: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--text-primary)',
          zIndex: 10,
          backdropFilter: 'blur(8px)',
        }}
      >
        {darkMode ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
        )}
      </button>

      <div 
        className="glass-card card-hover"
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '48px',
          borderRadius: '20px',
          boxShadow: darkMode 
            ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)' 
            : '0 25px 50px -12px rgba(79, 70, 229, 0.1)',
          zIndex: 1,
          position: 'relative',
        }}
      >
        {/* Logo area */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            width: '48px', 
            height: '48px', 
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #4F46E5, #06B6D4)',
            marginBottom: '16px'
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--bg-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
          <h1 style={{ 
            fontSize: '28px', 
            fontWeight: 700, 
            margin: '0 0 8px 0',
            letterSpacing: '-0.02em'
          }}>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h1>
          <p style={{ 
            color: 'var(--text-secondary)', 
            fontSize: '15px',
            margin: 0
          }}>{mode === 'login' ? 'Sign in to access your AI CRM Dashboard.' : 'Register your credentials to access the AI CRM Dashboard.'}</p>
        </div>

        {errorMsg && (
          <div style={{ background: darkMode ? 'rgba(239, 68, 68, 0.1)' : '#FEE2E2', color: '#EF4444', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', fontSize: '14px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {mode === 'register' && (
            <div>
              <label style={{ 
                display: 'block', 
                fontSize: '14px', 
                fontWeight: 500, 
                marginBottom: '8px',
                color: 'var(--text-primary)'
              }}>Full Name</label>
              <input 
                type="text" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
                style={{
                  width: '100%',
                  height: '52px',
                  padding: '0 16px',
                  borderRadius: '14px',
                  border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  background: darkMode ? 'rgba(15,23,42,0.5)' : 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: '15px',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                }}
              />
            </div>
          )}
          {/* Email Input */}
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: 500, 
              marginBottom: '8px',
              color: 'var(--text-primary)'
            }}>Email Address</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', top: '50%', left: '16px', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', display: 'flex' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
              </div>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter the email"
                required
                style={{
                  width: '100%',
                  height: '52px',
                  padding: '0 16px 0 48px',
                  borderRadius: '14px',
                  border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  background: darkMode ? 'rgba(15,23,42,0.5)' : 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: '15px',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#4F46E5';
                  e.target.style.boxShadow = '0 0 0 3px rgba(79, 70, 229, 0.2)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
                  e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.02)';
                }}
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: 500, 
              marginBottom: '8px',
              color: 'var(--text-primary)'
            }}>Password</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', top: '50%', left: '16px', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', display: 'flex' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              </div>
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter the password"
                required
                style={{
                  width: '100%',
                  height: '52px',
                  padding: '0 48px',
                  borderRadius: '14px',
                  border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  background: darkMode ? 'rgba(15,23,42,0.5)' : 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: '15px',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#4F46E5';
                  e.target.style.boxShadow = '0 0 0 3px rgba(79, 70, 229, 0.2)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
                  e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.02)';
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ 
                  position: 'absolute', 
                  top: '50%', 
                  right: '16px', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--text-tertiary)', 
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  padding: 0
                }}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                )}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '-4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" style={{ 
                width: '16px', 
                height: '16px', 
                accentColor: '#4F46E5',
                cursor: 'pointer'
              }} />
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Remember me</span>
            </label>
            <a href="#" style={{ 
              fontSize: '14px', 
              color: '#4F46E5', 
              textDecoration: 'none',
              fontWeight: 500
            }}>Forgot Password?</a>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              height: '52px',
              background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
              color: 'var(--bg-card)',
              border: 'none',
              borderRadius: '14px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(79, 70, 229, 0.4)',
              transition: 'all 0.2s ease',
              marginTop: '8px',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseOver={(e) => {
              if(!isLoading) e.currentTarget.style.transform = 'translateY(-1px)';
              if(!isLoading) e.currentTarget.style.boxShadow = '0 6px 20px rgba(79, 70, 229, 0.5)';
            }}
            onMouseOut={(e) => {
              if(!isLoading) e.currentTarget.style.transform = 'translateY(0)';
              if(!isLoading) e.currentTarget.style.boxShadow = '0 4px 14px rgba(79, 70, 229, 0.4)';
            }}
            onMouseDown={(e) => {
              if(!isLoading) e.currentTarget.style.transform = 'translateY(1px)';
            }}
            onMouseUp={(e) => {
              if(!isLoading) e.currentTarget.style.transform = 'translateY(-1px)';
            }}
          >
            {isLoading ? (
              <div style={{
                width: '20px',
                height: '20px',
                border: '3px solid rgba(255,255,255,0.3)',
                borderTopColor: 'var(--bg-card)',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
            ) : (
              mode === 'login' ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setErrorMsg('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#4F46E5',
              fontWeight: 600,
              cursor: 'pointer',
              padding: 0,
              fontSize: '14px',
            }}
          >
            {mode === 'login' ? 'Register' : 'Sign In'}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '12px', color: darkMode ? 'var(--text-secondary)' : 'var(--text-tertiary)' }}>
            <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy Policy</a>
            <span>•</span>
            <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Terms & Conditions</a>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
