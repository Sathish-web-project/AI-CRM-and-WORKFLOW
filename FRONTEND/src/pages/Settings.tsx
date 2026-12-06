import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import Cropper from 'react-easy-crop'
import {
  LogOut,
  FileText,
  ShieldCheck,
  User,
  Building2,
  Users,
  Plug,
  CreditCard,
  Lock,
  Key,
  Search,
  ChevronRight,
  Eye,
  RotateCcw,
  Trash2,
  Bell,
  AlertTriangle,
  X,
  Settings as SettingsIcon,
} from 'lucide-react'
import { getCroppedImg } from '../utils/cropImage'
import { useUser, UserProfile } from '../UserContext'
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal'
import LegalDocumentModal from '../components/LegalDocumentModal'
import CompanySettingsTab from '../components/settings/CompanySettingsTab'
import UsersRolesSettingsTab from '../components/settings/UsersRolesSettingsTab'
import IntegrationsSettingsTab from '../components/settings/IntegrationsSettingsTab'
import BillingSettingsTab from '../components/settings/BillingSettingsTab'
import SecuritySettingsTab from '../components/settings/SecuritySettingsTab'
import ApiKeysSettingsTab from '../components/settings/ApiKeysSettingsTab'
import type { ThemeMode } from '../App'

export type SettingsTabId = 'Profile' | 'Company' | 'Users & Roles' | 'Integrations' | 'Billing' | 'Security' | 'API Keys'

interface SettingsNavMeta {
  id: SettingsTabId
  label: string
  subtitle: string
  keywords: string[]
  icon: React.ComponentType<{ className?: string }>
}

const SETTINGS_NAV: SettingsNavMeta[] = [
  { id: 'Profile', label: 'Profile', subtitle: 'Personal info, preferences & alerts', keywords: ['profile', 'avatar', 'timezone', 'language', 'currency', 'theme', 'notifications', 'name', 'email'], icon: User },
  { id: 'Company', label: 'Company', subtitle: 'Organization, GSTIN, address & branches', keywords: ['company', 'gst', 'gstin', 'pan', 'cin', 'branch', 'logo', 'favicon', 'invoice prefix', 'address'], icon: Building2 },
  { id: 'Users & Roles', label: 'Users & Roles', subtitle: 'Accounts, RBAC matrix & client portal', keywords: ['users', 'roles', 'permissions', 'rbac', 'client portal', 'access', 'invite'], icon: Users },
  { id: 'Integrations', label: 'Integrations', subtitle: 'Email, payment gateways, storage & AI', keywords: ['smtp', 'gmail', 'outlook', 'whatsapp', 'razorpay', 'stripe', 'paypal', 'drive', 'slack', 'openai', 'gemini'], icon: Plug },
  { id: 'Billing', label: 'Billing', subtitle: 'Plans, usage quotas & billing invoices', keywords: ['billing', 'plan', 'subscription', 'usage', 'payment method', 'invoice', 'upgrade'], icon: CreditCard },
  { id: 'Security', label: 'Security', subtitle: 'Password policy, 2FA, sessions & logs', keywords: ['security', 'password', '2fa', 'two-factor', 'recovery', 'session', 'ip', 'audit'], icon: Lock },
  { id: 'API Keys', label: 'API Keys', subtitle: 'Developer tokens, scopes, docs & webhooks', keywords: ['api', 'key', 'token', 'webhook', 'scope', 'docs', 'rate limit'], icon: Key },
]

interface SettingsProps {
  onLogout?: () => void
  themeMode?: ThemeMode
  onSetThemeMode?: (mode: ThemeMode) => void
}

export default function Settings({ onLogout, themeMode = 'dark', onSetThemeMode }: SettingsProps) {
  const { profile: globalProfile, saveProfile } = useUser()
  const [activeTab, setActiveTab] = useState<SettingsTabId>('Profile')
  const [navSearch, setNavSearch] = useState('')
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null)

  // Profile form state
  const [profile, setProfile] = useState<UserProfile>(globalProfile)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [viewProfileOpen, setViewProfileOpen] = useState(false)
  const [pendingTabSwitch, setPendingTabSwitch] = useState<SettingsTabId | null>(null)

  // Crop state
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setProfile(globalProfile)
  }, [globalProfile])

  const isProfileDirty = useMemo(() => {
    return JSON.stringify(profile) !== JSON.stringify(globalProfile)
  }, [profile, globalProfile])

  const filteredNav = useMemo(() => {
    const q = navSearch.trim().toLowerCase()
    if (!q) return SETTINGS_NAV
    return SETTINGS_NAV.filter(
      (n) => n.label.toLowerCase().includes(q) || n.subtitle.toLowerCase().includes(q) || n.keywords.some((k) => k.includes(q))
    )
  }, [navSearch])

  const handleSelectTab = (target: SettingsTabId) => {
    if (activeTab === 'Profile' && target !== 'Profile' && isProfileDirty) {
      setPendingTabSwitch(target)
      return
    }
    setActiveTab(target)
  }

  const initials = `${(profile.firstName || 'U').charAt(0)}${(profile.lastName || '').charAt(0)}`.toUpperCase()

  const onCropComplete = useCallback((_croppedArea: any, areaPixels: any) => {
    setCroppedAreaPixels(areaPixels)
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setProfileMsg({ type: 'error', text: 'Only JPG, PNG, or WebP profile images are allowed.' })
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileMsg({ type: 'error', text: 'Profile image size exceeds 5MB limit.' })
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = (event) => {
      if (event.target?.result) setImageToCrop(event.target.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleSaveCrop = async () => {
    if (!imageToCrop || !croppedAreaPixels) return
    try {
      const croppedImage = await getCroppedImg(imageToCrop, croppedAreaPixels)
      setProfile((prev) => ({ ...prev, avatar: croppedImage }))
      setImageToCrop(null)
      setProfileMsg({ type: 'success', text: 'Cropped image ready. Click Save Changes to persist.' })
    } catch {
      setProfileMsg({ type: 'error', text: 'Unable to crop selected image.' })
    }
  }

  const handleSaveProfile = async () => {
    if (!profile.firstName.trim()) {
      setProfileMsg({ type: 'error', text: 'First Name is required.' })
      return
    }
    if (!profile.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) {
      setProfileMsg({ type: 'error', text: 'Enter a valid Email Address.' })
      return
    }
    setIsSavingProfile(true)
    setProfileMsg(null)
    try {
      const updated = await saveProfile(profile)
      setProfile(updated)
      setProfileMsg({ type: 'success', text: 'Personal profile and preferences saved successfully.' })
      setTimeout(() => setProfileMsg(null), 4000)
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err?.response?.data?.message || 'Failed to save profile settings.' })
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleLogoutClick = () => {
    if (onLogout) {
      onLogout()
    } else {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      window.location.reload()
    }
  }

  const currentNavMeta = SETTINGS_NAV.find((n) => n.id === activeTab) || SETTINGS_NAV[0]
  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] transition-colors'

  return (
    <div className="space-y-5 animate-slide-up pb-12 max-w-[1440px] mx-auto">
      {/* Enterprise Settings Header */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">Enterprise Settings &amp; Administration</h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Centralized configuration for personal workspace preferences, organization GST/branding, RBAC, integrations, billing, security &amp; developer APIs.
            </p>
          </div>
        </div>
        <div className="relative w-full lg:w-72 text-xs">
          <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Search settings (GST, 2FA, webhooks...)"
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
          />
        </div>
      </div>

      {/* Two-Column Workspace */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* LEFT SETTINGS NAVIGATION */}
        <aside className="w-full lg:w-64 shrink-0 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5 lg:sticky lg:top-4">
          <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {filteredNav.length === 0 ? (
              <div className="p-3 text-xs text-[var(--text-tertiary)]">No matching section</div>
            ) : (
              filteredNav.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer shrink-0 lg:w-full border ${active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--color-primary)]' : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      <div className="hidden lg:block text-[10px] text-[var(--text-tertiary)] truncate">{item.subtitle}</div>
                    </div>
                    {active && <ChevronRight className="w-3.5 h-3.5 hidden lg:block shrink-0" />}
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* RIGHT DYNAMIC WORKSPACE */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Breadcrumb & Active Section Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]">
                <span>Settings</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-[var(--color-primary)] font-semibold">{currentNavMeta.label}</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)] mt-0.5">{currentNavMeta.label} Configuration</h2>
            </div>
            {activeTab === 'Profile' && isProfileDirty && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
                Unsaved Changes
              </span>
            )}
          </div>

          {activeTab === 'Profile' && (
            <div className="space-y-5">
              {profileMsg && (
                <div className={`px-4 py-3 rounded-xl text-xs font-medium border ${profileMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
                  {profileMsg.text}
                </div>
              )}

              {/* Profile Information Card */}
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">Personal &amp; Account Identity</h3>
                    <p className="text-xs text-[var(--text-tertiary)]">Manage your public profile, contact details, and avatar image</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setViewProfileOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                      <Eye className="w-3.5 h-3.5 text-[var(--color-primary)]" /> View Profile
                    </button>
                    {isProfileDirty && (
                      <button type="button" onClick={() => { setProfile(globalProfile); setProfileMsg(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Avatar Upload + Crop + Remove */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)]">
                  <div className="w-16 h-16 rounded-full bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 flex items-center justify-center overflow-hidden text-lg font-bold text-[var(--color-primary)] shrink-0">
                    {profile.avatar ? (
                      <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : initials}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="file"
                        accept="image/png, image/jpeg, image/webp"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="max-w-xs text-xs text-[var(--text-secondary)] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-1.5 cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--color-primary-soft)] file:text-[var(--color-primary)] hover:file:bg-[var(--color-primary)] hover:file:text-[var(--text-on-primary)] file:cursor-pointer file:transition-colors"
                      />
                      {profile.avatar && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfile((prev) => ({ ...prev, avatar: null }))
                            if (fileInputRef.current) fileInputRef.current.value = ''
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove Image
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">
                      Supports JPG, PNG, WebP up to 5MB. Selecting a file launches interactive square/round image cropping.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">First Name *</label>
                    <input value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} placeholder="First name" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Last Name</label>
                    <input value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} placeholder="Last name" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Display Name</label>
                    <input value={profile.displayName || ''} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} placeholder="Preferred display name" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Email Address *</label>
                    <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="name@srwebworks.com" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone Number</label>
                    <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 ..." className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Username</label>
                    <input value={profile.username || ''} onChange={(e) => setProfile({ ...profile, username: e.target.value })} placeholder="Username handle" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Job Title</label>
                    <input value={profile.jobTitle || ''} onChange={(e) => setProfile({ ...profile, jobTitle: e.target.value })} placeholder="e.g. Technical Architect" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                    <input value={profile.department || ''} onChange={(e) => setProfile({ ...profile, department: e.target.value })} placeholder="e.g. Management" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Assigned Role</label>
                    <input value={profile.role} disabled className={`${inputCls} opacity-70 cursor-not-allowed`} title="Managed via Roles & Permissions" />
                  </div>
                </div>
              </div>

              {/* Personal Regional & Workspace Preferences */}
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">Personal Workspace &amp; Regional Preferences</h3>
                  <p className="text-xs text-[var(--text-tertiary)]">Configure timezone, date formatting, landing module, and supported theme mode</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Timezone</label>
                    <select value={profile.timezone} onChange={(e) => setProfile({ ...profile, timezone: e.target.value })} className={inputCls}>
                      <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
                      <option value="Indian Standard Time (IST)">Indian Standard Time (IST)</option>
                      <option value="UTC">UTC</option>
                      <option value="America/New_York (EST)">America/New_York (EST)</option>
                      <option value="Europe/London (GMT)">Europe/London (GMT)</option>
                      <option value="Asia/Dubai (GST)">Asia/Dubai (GST)</option>
                      <option value="Asia/Singapore (SGT)">Asia/Singapore (SGT)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Language</label>
                    <select value={profile.language || 'English (US)'} onChange={(e) => setProfile({ ...profile, language: e.target.value })} className={inputCls}>
                      <option value="English (US)">English (US)</option>
                      <option value="English (UK)">English (UK)</option>
                      <option value="English (India)">English (India)</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Tamil">Tamil</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Date Format</label>
                    <select value={profile.dateFormat || 'DD/MM/YYYY'} onChange={(e) => setProfile({ ...profile, dateFormat: e.target.value })} className={inputCls}>
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Time Format</label>
                    <select value={profile.timeFormat || '12-hour (AM/PM)'} onChange={(e) => setProfile({ ...profile, timeFormat: e.target.value })} className={inputCls}>
                      <option value="12-hour (AM/PM)">12-hour (AM/PM)</option>
                      <option value="24-hour">24-hour</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Preferred Currency</label>
                    <select value={profile.preferredCurrency || 'INR (₹)'} onChange={(e) => setProfile({ ...profile, preferredCurrency: e.target.value })} className={inputCls}>
                      <option value="INR (₹)">INR (₹)</option>
                      <option value="USD ($)">USD ($)</option>
                      <option value="EUR (€)">EUR (€)</option>
                      <option value="GBP (£)">GBP (£)</option>
                      <option value="AED (د.إ)">AED (د.إ)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Default Landing Page</label>
                    <select value={profile.defaultLandingPage || 'dashboard'} onChange={(e) => setProfile({ ...profile, defaultLandingPage: e.target.value })} className={inputCls}>
                      <option value="dashboard">Executive Dashboard</option>
                      <option value="leads">Leads Workspace</option>
                      <option value="projects">Projects Hub</option>
                      <option value="tasks">Tasks Board</option>
                      <option value="ai">NEXORA AI Assistant</option>
                      <option value="reports">Analytics &amp; Reports</option>
                    </select>
                  </div>
                  {onSetThemeMode && (
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Theme Preference</label>
                      <select value={themeMode} onChange={(e) => onSetThemeMode(e.target.value as ThemeMode)} className={inputCls}>
                        <option value="dark">Dark Green Enterprise</option>
                        <option value="light">Light Classic</option>
                        <option value="system">System Default</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    disabled={!isProfileDirty}
                    onClick={() => { setProfile(globalProfile); setProfileMsg(null); }}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                  >
                    Cancel Changes
                  </button>
                  <button
                    type="button"
                    disabled={isSavingProfile}
                    onClick={handleSaveProfile}
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {isSavingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>

              {/* Notification Preferences */}
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[var(--color-primary)]" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">Personal Notification Preferences</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={isSavingProfile}
                    className="px-3 py-1.5 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] text-xs font-semibold cursor-pointer"
                  >
                    Save Preferences
                  </button>
                </div>
                {[
                  { key: 'newLead' as const, label: 'New lead assigned', sub: 'Receive instant alerts when leads are routed to your queue' },
                  { key: 'dealStage' as const, label: 'Deal stage transitions', sub: 'Get notified when pipeline opportunities advance or close' },
                  { key: 'meetingReminder' as const, label: 'Meeting reminders', sub: '24h and 1h notifications before scheduled client meetings' },
                  { key: 'aiInsights' as const, label: 'NEXORA AI digest', sub: 'Weekly AI summary of overdue risk and pipeline health' },
                  { key: 'teamActivity' as const, label: 'Team milestone updates', sub: 'Track project status updates from team members' },
                ].map((item, i) => {
                  const activeVal = Boolean(profile.notificationPrefs?.[item.key])
                  return (
                    <div key={item.key} className={`flex items-center justify-between py-3 ${i < 4 ? 'border-b border-[var(--border-color)]' : ''}`}>
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">{item.label}</div>
                        <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{item.sub}</div>
                      </div>
                      <Toggle
                        checked={activeVal}
                        onChange={(next) =>
                          setProfile((prev) => ({
                            ...prev,
                            notificationPrefs: {
                              ...(prev.notificationPrefs || { newLead: true, dealStage: true, meetingReminder: true, aiInsights: false, teamActivity: false }),
                              [item.key]: next,
                            },
                          }))
                        }
                      />
                    </div>
                  )
                })}
              </div>

              {/* Account Session & Legal Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">Account Session</div>
                    <div className="text-xs text-[var(--text-secondary)] mt-1">Sign out cleanly and revoke active browser session tokens.</div>
                  </div>
                  <button type="button" onClick={handleLogoutClick} className="crm-btn-danger inline-flex items-center gap-1.5 px-4 py-2 text-xs shrink-0">
                    <LogOut size={14} /> Logout
                  </button>
                </div>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">Legal &amp; Compliance</div>
                    <div className="text-xs text-[var(--text-secondary)] mt-1">Enterprise Privacy Policy &amp; Terms of Service.</div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button type="button" onClick={() => setLegalDoc('privacy')} className="crm-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold">
                      <ShieldCheck size={13} /> Privacy
                    </button>
                    <button type="button" onClick={() => setLegalDoc('terms')} className="crm-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold">
                      <FileText size={13} /> Terms
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Company' && <CompanySettingsTab />}
          {activeTab === 'Users & Roles' && <UsersRolesSettingsTab />}
          {activeTab === 'Integrations' && <IntegrationsSettingsTab />}
          {activeTab === 'Billing' && <BillingSettingsTab />}
          {activeTab === 'Security' && <SecuritySettingsTab />}
          {activeTab === 'API Keys' && <ApiKeysSettingsTab />}
        </div>
      </div>

      {/* Crop Modal */}
      {imageToCrop && (
        <ModalPortal>
          <div {...backdropCloseProps(() => { setImageToCrop(null); if (fileInputRef.current) fileInputRef.current.value = ''; })} className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/80 p-4">
            <div className="relative w-[380px] max-w-[90vw] h-[380px] bg-[var(--bg-card)] rounded-2xl overflow-hidden border border-[var(--border-color)]">
              <Cropper image={imageToCrop} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onCropComplete={onCropComplete} onZoomChange={setZoom} />
            </div>
            <div className="w-[380px] max-w-[90vw] py-5">
              <input type="range" value={zoom} min={1} max={3} step={0.1} aria-labelledby="Zoom" onChange={(e) => setZoom(Number(e.target.value))} className="w-full mb-4 accent-[var(--color-primary)]" />
              <div className="flex gap-2.5 justify-end">
                <button type="button" onClick={() => { setImageToCrop(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                  Cancel
                </button>
                <button type="button" onClick={handleSaveCrop} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer">
                  Apply Crop
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* View Profile Summary Modal */}
      {viewProfileOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setViewProfileOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Personal Profile Card Preview</h3>
                <button type="button" onClick={() => setViewProfileOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="w-14 h-14 rounded-full bg-[var(--color-primary-soft)] flex items-center justify-center overflow-hidden font-bold text-base text-[var(--color-primary)] shrink-0">
                  {profile.avatar ? <img src={profile.avatar} alt="" className="w-full h-full object-cover" /> : initials}
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">{profile.displayName || `${profile.firstName} ${profile.lastName}`}</div>
                  <div className="text-[var(--color-primary)] font-semibold">{profile.jobTitle || profile.role}</div>
                  <div className="text-[var(--text-tertiary)]">{profile.email}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]"><span className="text-[var(--text-tertiary)]">Department:</span> <strong className="text-[var(--text-primary)]">{profile.department || 'General'}</strong></div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]"><span className="text-[var(--text-tertiary)]">Timezone:</span> <strong className="text-[var(--text-primary)]">{profile.timezone}</strong></div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]"><span className="text-[var(--text-tertiary)]">Currency:</span> <strong className="text-[var(--text-primary)]">{profile.preferredCurrency}</strong></div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]"><span className="text-[var(--text-tertiary)]">Date Format:</span> <strong className="text-[var(--text-primary)]">{profile.dateFormat}</strong></div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Unsaved Changes Prompt when switching away from Profile */}
      {pendingTabSwitch && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setPendingTabSwitch(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">Unsaved Profile Changes</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">You have unsaved changes in your Profile section. Save or discard before navigating to {pendingTabSwitch}?</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPendingTabSwitch(null)} className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] font-semibold cursor-pointer">Stay Here</button>
                <button
                  type="button"
                  onClick={() => {
                    const t = pendingTabSwitch
                    setProfile(globalProfile)
                    setPendingTabSwitch(null)
                    if (t) setActiveTab(t)
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-semibold cursor-pointer"
                >
                  Discard &amp; Switch
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      <LegalDocumentModal docType={legalDoc} onClose={() => setLegalDoc(null)} onSwitchDoc={setLegalDoc} />
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-10 h-5 rounded-full relative transition-colors border-none cursor-pointer shrink-0 ${checked ? 'bg-[var(--color-primary)]' : 'bg-[var(--border-color)]'}`}
    >
      <span className={`block w-4 h-4 rounded-full bg-[var(--bg-card)] shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  )
}
