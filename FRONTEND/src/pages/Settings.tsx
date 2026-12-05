import { useState, useRef, useCallback, useEffect } from 'react'
import { LogOut, ShieldCheck, FileText } from 'lucide-react'
import { useUser } from '../UserContext'
import Cropper from 'react-easy-crop'
import { getCroppedImg } from '../utils/cropImage'
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal'
import LegalDocumentModal, { LegalDocType } from '../components/LegalDocumentModal'
import CompanySettingsTab from '../components/settings/CompanySettingsTab'
import UsersRolesSettingsTab from '../components/settings/UsersRolesSettingsTab'
import IntegrationsSettingsTab from '../components/settings/IntegrationsSettingsTab'
import BillingSettingsTab from '../components/settings/BillingSettingsTab'
import SecuritySettingsTab from '../components/settings/SecuritySettingsTab'
import ApiKeysSettingsTab from '../components/settings/ApiKeysSettingsTab'

const tabs = ['Profile', 'Company', 'Users & Roles', 'Integrations', 'Billing', 'Security', 'API Keys']

function ProfileForm() {
  const { profile: globalProfile, saveProfile } = useUser();
  const [profile, setProfile] = useState(globalProfile);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProfile(globalProfile);
  }, [globalProfile]);

  const initials = `${(profile.firstName || 'U').charAt(0)}${(profile.lastName || '').charAt(0)}`.toUpperCase();

  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSaveCrop = async () => {
    if (!imageToCrop || !croppedAreaPixels) return;
    try {
      const croppedImage = await getCroppedImg(imageToCrop, croppedAreaPixels);
      setProfile((prev) => ({ ...prev, avatar: croppedImage }));
      setImageToCrop(null);
      setSaveMessage(null);
    } catch (e) {
      console.error(e);
      alert('Error cropping image');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImageToCrop(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleSave = async () => {
    if (!profile.firstName.trim()) {
      setSaveMessage({ type: 'error', text: 'First Name is required.' });
      return;
    }
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const saved = await saveProfile(profile);
      setProfile(saved);
      setSaveMessage({ type: 'success', text: 'Profile details and photo saved successfully!' });
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err: any) {
      console.error('Failed to save profile:', err);
      setSaveMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to save profile changes. Please try again.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        borderRadius: 16,
        border: '1px solid var(--border-color)',
        padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 20 }}>Profile Information</div>
      <div style={{ display: 'flex', gap: 20, marginBottom: 24, alignItems: 'center' }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--bg-card)',
            fontSize: 24,
            fontWeight: 700,
            overflow: 'hidden',
          }}
        >
          {profile.avatar ? (
            <img src={profile.avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : initials}
        </div>
        <div>
          <input 
            type="file" 
            accept="image/png, image/jpeg" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            onChange={handleFileChange} 
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: '1px solid var(--color-primary)',
              background: 'transparent',
              color: 'var(--color-primary)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              fontFamily: 'Inter, sans-serif',
              marginRight: 8,
            }}
          >
            Upload Photo
          </button>
          <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>JPG, PNG up to 5MB</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {[
          { key: 'firstName', label: 'First Name' },
          { key: 'lastName', label: 'Last Name' },
          { key: 'email', label: 'Email' },
          { key: 'phone', label: 'Phone' },
          { key: 'role', label: 'Role' },
          { key: 'timezone', label: 'Timezone' },
        ].map((field) => (
          <div key={field.key}>
            <label
              style={{
                display: 'block',
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: 6,
              }}
            >
              {field.label}
            </label>
            <input placeholder={`Enter ${field.label.toLowerCase()}`}
              value={profile[field.key as keyof typeof profile] || ''}
              onChange={(e) => setProfile({ ...profile, [field.key]: e.target.value })}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 9,
                border: '1px solid var(--border-color)',
                fontSize: 13,
                color: 'var(--text-primary)',
                outline: 'none',
                fontFamily: 'Inter, sans-serif',
                background: 'var(--bg-main)',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = 'var(--color-primary)' }}
              onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = 'var(--border-color)' }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 30, gap: 16 }}>
        <div>
          {saveMessage && (
            <span style={{ fontSize: 13, fontWeight: 600, color: saveMessage.type === 'success' ? '#10B981' : '#EF4444' }}>
              {saveMessage.text}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          style={{
            padding: '10px 24px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
            color: '#fff',
            fontSize: 14,
            fontWeight: 600,
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.7 : 1,
            boxShadow: '0 4px 12px rgba(79,70,229,0.3)',
            transition: 'transform 0.1s',
          }}
          onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
          onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        >
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {imageToCrop && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setImageToCrop(null))} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div style={{ position: 'relative', width: 380, maxWidth: '90vw', height: 380, background: 'var(--bg-card)', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            <div style={{ width: 380, maxWidth: '90vw', padding: '20px 0' }}>
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.1}
                aria-labelledby="Zoom"
                onChange={(e) => {
                  setZoom(Number(e.target.value))
                }}
                style={{ width: '100%', marginBottom: 20 }}
              />
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setImageToCrop(null)} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#475569', color: '#fff', cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
                <button type="button" onClick={handleSaveCrop} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'var(--color-primary)', color: '#fff', cursor: 'pointer', fontWeight: 500 }}>Apply Crop</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  )
}

export default function Settings({ onLogout }: { onLogout?: () => void }) {
  const [activeTab, setActiveTab] = useState('Profile')
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null)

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

  return (
    <div className="flex flex-col md:flex-row gap-6 max-w-[1180px] w-full">
      {/* Tab sidebar */}
      <div
        style={{
          width: 180,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: 'none',
              background: activeTab === tab ? 'var(--hover-bg)' : 'transparent',
              color: activeTab === tab ? 'var(--color-primary)' : 'var(--text-secondary)',
              fontSize: 13,
              fontWeight: activeTab === tab ? 600 : 400,
              cursor: 'pointer',
              textAlign: 'left',
              fontFamily: 'Inter, sans-serif',
              transition: 'all 0.1s',
            }}
            onMouseEnter={(e) => {
              if (activeTab !== tab) (e.currentTarget as HTMLElement).style.background = 'var(--bg-main)'
            }}
            onMouseLeave={(e) => {
              if (activeTab !== tab) (e.currentTarget as HTMLElement).style.background = 'transparent'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {activeTab === 'Profile' && (
          <>
            <ProfileForm />
            <div
              style={{
                background: 'var(--bg-card)',
                borderRadius: 16,
                border: '1px solid var(--border-color)',
                padding: 24,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16 }}>Notification Preferences</div>
              {[
                { label: 'New lead assigned', sub: 'Receive notifications when leads are assigned to you', on: true },
                { label: 'Deal stage changes', sub: 'Get notified when deals move between stages', on: true },
                { label: 'Meeting reminders', sub: '24h and 1h before scheduled meetings', on: true },
                { label: 'AI insights', sub: 'Weekly AI-generated performance insights', on: false },
                { label: 'Team activity', sub: "See what your team members are working on", on: false },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 0',
                    borderBottom: i < 4 ? '1px solid var(--border-color)' : 'none',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{item.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{item.sub}</div>
                  </div>
                  <Toggle defaultOn={item.on} />
                </div>
              ))}
            </div>
            <div
              className="crm-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="text-[15px] font-semibold text-[var(--text-primary)]">Account Session</div>
                <div className="text-xs text-[var(--text-secondary)] mt-1">
                  Sign out of your current BMS session and return to the Sign In form.
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogoutClick}
                className="crm-btn-danger inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0"
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>

            <div className="crm-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[15px] font-semibold text-[var(--text-primary)]">Legal &amp; Compliance</div>
                <div className="text-xs text-[var(--text-secondary)] mt-1">
                  Review the SR WEBWORKS BMS Privacy Policy and Terms &amp; Conditions.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setLegalDoc('privacy')}
                  className="crm-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <ShieldCheck size={14} />
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => setLegalDoc('terms')}
                  className="crm-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <FileText size={14} />
                  Terms &amp; Conditions
                </button>
              </div>
            </div>
          </>
        )}

        <LegalDocumentModal
          docType={legalDoc}
          onClose={() => setLegalDoc(null)}
          onSwitchDoc={setLegalDoc}
        />

        {activeTab === 'Company' && <CompanySettingsTab />}
        {activeTab === 'Users & Roles' && <UsersRolesSettingsTab />}
        {activeTab === 'Integrations' && <IntegrationsSettingsTab />}
        {activeTab === 'Billing' && <BillingSettingsTab />}
        {activeTab === 'Security' && <SecuritySettingsTab />}
        {activeTab === 'API Keys' && <ApiKeysSettingsTab />}
      </div>
    </div>
  )
}

function Toggle({ defaultOn, onChange }: { defaultOn: boolean; onChange?: (on: boolean) => void }) {
  const [on, setOn] = useState(defaultOn)
  return (
    <div
      onClick={() => {
        const next = !on
        setOn(next)
        onChange?.(next)
      }}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        background: on ? 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' : 'var(--border-color)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background 0.2s',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: 'var(--bg-card)',
          top: 3,
          left: on ? 21 : 3,
          transition: 'left 0.2s',
          boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
        }}
      />
    </div>
  )
}
