import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Sun, Moon, ArrowRight, User, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import LegalDocumentModal, { LegalDocType } from '../components/LegalDocumentModal';
import { clearAuthStorage } from '../utils/api';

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
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [companyBranding] = useState<{ companyName: string; logoUrl: string | null }>(() => {
    try {
      const raw = localStorage.getItem('nexora_company_branding');
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return { companyName: 'SR WEBWORKS', logoUrl: null };
  });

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
      const apiBase = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5001/api/v1';
      const endpoint = mode === 'register'
        ? `${apiBase}/auth/register`
        : `${apiBase}/auth/login`;
      const payload = mode === 'register'
        ? { name: fullName.trim(), email: trimmedEmail, password, rememberMe }
        : { email: trimmedEmail, password, rememberMe };

      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success && data.data?.accessToken) {
        clearAuthStorage();
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('accessToken', data.data.accessToken);
        if (data.data.refreshToken) {
          storage.setItem('refreshToken', data.data.refreshToken);
        }
        if (data.data.user) {
          const rawAvatar = data.data.user.avatar || null;
          const avatarUrl = rawAvatar && rawAvatar.startsWith('/uploads/') ? `http://localhost:5001${rawAvatar}` : rawAvatar;
          storage.setItem('user', JSON.stringify(data.data.user));
          storage.setItem('nexus_user_profile', JSON.stringify({
            firstName: data.data.user.firstName || 'User',
            lastName: data.data.user.lastName || '',
            email: data.data.user.email,
            phone: data.data.user.phone || '',
            role: data.data.user.role || 'Staff',
            timezone: data.data.user.timezone || 'Indian Standard Time (IST)',
            avatar: avatarUrl,
          }));
        }
        window.dispatchEvent(new Event('auth:login'));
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

  return (
    <div
      className={`min-h-screen w-full relative flex items-center justify-center p-4 sm:p-6 overflow-hidden fade-in bg-[var(--bg-main)] text-[var(--text-primary)] ${darkMode ? 'dark' : ''}`}
      style={{
        backgroundImage: darkMode
          ? 'radial-gradient(circle at 15% 20%, rgba(85, 181, 141, 0.14), transparent 38%), radial-gradient(circle at 85% 80%, rgba(214, 180, 111, 0.1), transparent 40%), linear-gradient(rgba(185, 200, 191, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(185, 200, 191, 0.04) 1px, transparent 1px)'
          : 'radial-gradient(circle at 15% 20%, rgba(23, 76, 60, 0.08), transparent 42%), radial-gradient(circle at 85% 80%, rgba(214, 168, 95, 0.13), transparent 42%), linear-gradient(rgba(23, 76, 60, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(23, 76, 60, 0.035) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 44px 44px, 44px 44px'
      }}
    >
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={onToggleDark}
        aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="fixed top-5 right-5 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] text-xs font-semibold shadow-[var(--shadow-sm)] hover:border-[var(--color-primary)] transition-all cursor-pointer"
      >
        {darkMode ? <Sun className="w-4 h-4 text-[var(--color-highlight)]" /> : <Moon className="w-4 h-4 text-[var(--color-primary)]" />}
        <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
      </button>

      {/* Main Enterprise Auth Card */}
      <div className="relative z-10 w-full max-w-[980px] grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)] overflow-hidden">
        {/* Left Brand Showcase */}
        <div
          className="hidden lg:flex lg:col-span-5 flex-col justify-between p-9 relative overflow-hidden"
          style={{
            background: darkMode
              ? 'linear-gradient(155deg, #1E2B24 0%, #171F1B 65%, #23332B 100%)'
              : 'linear-gradient(155deg, #174C3C 0%, #113A2E 68%, #1F614D 100%)',
            color: '#F4F1E9'
          }}
        >
          <div className="absolute -right-14 -top-14 w-52 h-52 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #D6A85F 0%, transparent 70%)' }} />
          <div className="absolute -left-12 -bottom-12 w-56 h-56 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #55B58D 0%, transparent 70%)' }} />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-[#D6B46F]" />
              <span>SR WEBWORKS • ENTERPRISE BMS</span>
            </div>

            <h2 className="mt-7 text-3xl font-extrabold leading-tight tracking-tight text-white">
              Orchestrate clients, revenue, &amp; delivery in one refined workspace.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Unified BMS pipelines, AI document insights, client onboarding, financial tracking, and team accountability built for high-growth teams.
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-8 border-t border-white/15">
            <div className="flex items-center gap-3 text-xs text-white/90">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#83C9A7]" />
              </div>
              <div>
                <div className="font-semibold">Role-Based Access &amp; Audit Trails</div>
                <div className="text-white/65">Granular permissions across Admin, Manager &amp; Staff</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/60 pt-2">
              <span>BMS - SR WEBWORKS</span>
              <span className="text-[#D6B46F] font-semibold">v2.0 SaaS Edition</span>
            </div>
          </div>
        </div>

        {/* Right Sign In Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-[var(--bg-card)]">
          <div className="flex items-center gap-3 mb-7">
            <div className={`w-11 h-11 rounded-2xl ${companyBranding.logoUrl ? 'bg-[var(--bg-elevated)] border border-[var(--border-color)]' : 'bg-gradient-premium'} flex items-center justify-center shadow-[var(--shadow-sm)] shrink-0 overflow-hidden`}>
              {companyBranding.logoUrl ? (
                <img src={companyBranding.logoUrl} alt={companyBranding.companyName} className="w-full h-full object-cover" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-highlight)]">
                {companyBranding.companyName || 'SR WEBWORKS'}
              </div>
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-[var(--text-primary)] tracking-tight m-0">
                {mode === 'login' ? 'Welcome Back' : 'Create Workspace Account'}
              </h1>
            </div>
          </div>

          <p className="text-sm text-[var(--text-secondary)] mb-6 -mt-4">
            {mode === 'login'
              ? 'Sign in to access your enterprise BMS dashboard and workflows.'
              : 'Register your credentials to join the SR WEBWORKS BMS workspace.'}
          </p>

          {errorMsg && (
            <div
              className="mb-5 px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2.5"
              style={{
                background: 'rgba(217, 87, 87, 0.1)',
                borderColor: 'rgba(217, 87, 87, 0.32)',
                color: 'var(--color-danger)'
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  Full Name <span className="text-[var(--color-danger)]">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Email Address <span className="text-[var(--color-danger)]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Password <span className="text-[var(--color-danger)]">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full h-12 pl-10 pr-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] bg-transparent border-none p-0 cursor-pointer flex items-center"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded cursor-pointer"
                />
                <span>Remember me</span>
              </label>
              <a
                href="#forgot"
                onClick={(e) => {
                  e.preventDefault();
                  setErrorMsg('Contact your Workspace Administrator to reset your account password.');
                }}
                className="text-xs sm:text-sm font-semibold text-[var(--color-primary)] hover:underline no-underline"
              >
                Forgot Password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="crm-btn-primary w-full h-12 flex items-center justify-center gap-2 text-sm sm:text-base mt-2 disabled:opacity-60"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center mt-6 text-xs sm:text-sm text-[var(--text-secondary)]">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setErrorMsg('');
              }}
              className="bg-transparent border-none p-0 font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'Register' : 'Sign In'}
            </button>
          </div>

          <div className="flex justify-center gap-4 mt-6 pt-5 border-t border-[var(--border-color)] text-[11px] text-[var(--text-tertiary)]">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="bg-transparent border-none p-0 text-[11px] text-[var(--text-tertiary)] hover:text-[var(--color-primary)] hover:underline cursor-pointer transition-colors"
            >
              Privacy Policy
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="bg-transparent border-none p-0 text-[11px] text-[var(--text-tertiary)] hover:text-[var(--color-primary)] hover:underline cursor-pointer transition-colors"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>

      <LegalDocumentModal
        docType={legalDoc}
        companyName={companyBranding.companyName}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={setLegalDoc}
      />
    </div>
  );
}
