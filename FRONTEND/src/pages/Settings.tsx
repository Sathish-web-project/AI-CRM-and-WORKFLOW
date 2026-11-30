import { useState, useRef, useCallback } from 'react'
import { useUser } from '../UserContext'
import Cropper from 'react-easy-crop'
import { getCroppedImg } from '../utils/cropImage'

const tabs = ['Profile', 'Company', 'Users & Roles', 'Integrations', 'Billing', 'Security', 'API Keys']

const integrations = [
  { name: 'Google Calendar', desc: 'Sync meetings and events', status: true, logo: '📅', color: '#4285F4' },
  { name: 'Zoom', desc: 'Video meetings in one click', status: true, logo: '📹', color: '#2D8CFF' },
  { name: 'Slack', desc: 'Get deal alerts in Slack', status: false, logo: '💬', color: '#4A154B' },
  { name: 'Gmail', desc: 'Track email opens & replies', status: true, logo: '✉️', color: '#EA4335' },
  { name: 'Stripe', desc: 'Sync invoices and payments', status: false, logo: '💳', color: '#6772E5' },
  { name: 'WhatsApp Business', desc: 'Message leads directly', status: true, logo: '📱', color: '#25D366' },
  { name: 'OpenAI', desc: 'Power AI features', status: true, logo: '🤖', color: '#10A37F' },
  { name: 'Microsoft Teams', desc: 'Team collaboration', status: false, logo: '🔵', color: '#5558AF' },
]

function ProfileForm() {
  const { profile: globalProfile, setProfile: setGlobalProfile } = useUser();
  const [profile, setProfile] = useState(globalProfile);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();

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
      setProfile({ ...profile, avatar: croppedImage });
      setImageToCrop(null);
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
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setGlobalProfile(profile);
    }, 800);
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
            background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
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
              border: '1px solid #4F46E5',
              background: 'transparent',
              color: '#4F46E5',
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
            <input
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
              onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = '#4F46E5' }}
              onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = 'var(--border-color)' }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 30 }}>
        <button
          onClick={handleSave}
          style={{
            padding: '10px 24px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
            color: 'var(--bg-card)',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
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
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 400, height: 400, background: '#333', borderRadius: 12, overflow: 'hidden' }}>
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
          <div style={{ width: 400, padding: '20px 0' }}>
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
              <button onClick={() => setImageToCrop(null)} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#475569', color: 'var(--bg-card)', cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
              <button onClick={handleSaveCrop} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#4F46E5', color: 'var(--bg-card)', cursor: 'pointer', fontWeight: 500 }}>Apply Crop</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('Profile')
  const [intState, setIntState] = useState<Record<string, boolean>>(
    Object.fromEntries(integrations.map((i) => [i.name, i.status]))
  )

  return (
    <div style={{ display: 'flex', gap: 24, maxWidth: 900 }}>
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
              color: activeTab === tab ? '#4F46E5' : 'var(--text-secondary)',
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

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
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
          </>
        )}

        {activeTab === 'Integrations' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {integrations.map((int) => (
              <div
                key={int.name}
                style={{
                  background: 'var(--bg-card)',
                  borderRadius: 14,
                  border: '1px solid var(--border-color)',
                  padding: '16px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: int.color + '18',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    flexShrink: 0,
                  }}
                >
                  {int.logo}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{int.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{int.desc}</div>
                </div>
                <Toggle
                  defaultOn={intState[int.name]}
                  onChange={(on) => setIntState((p) => ({ ...p, [int.name]: on }))}
                />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Security' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              {
                title: 'Two-Factor Authentication',
                sub: 'Add an extra layer of security with 2FA via authenticator app',
                action: 'Enable 2FA',
                status: null,
              },
              {
                title: 'Active Sessions',
                sub: 'Manage where you\'re logged in',
                action: 'View Sessions',
                status: null,
              },
              {
                title: 'Change Password',
                sub: 'Update your password regularly to keep your account secure',
                action: 'Change Password',
                status: null,
              },
              {
                title: 'Audit Log',
                sub: 'See a full history of account activity and changes',
                action: 'View Log',
                status: null,
              },
            ].map((item, i) => (
              <div
                key={i}
                style={{
                  background: 'var(--bg-card)',
                  borderRadius: 14,
                  border: '1px solid var(--border-color)',
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{item.sub}</div>
                </div>
                <button
                  style={{
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: '1px solid #4F46E5',
                    background: 'transparent',
                    color: '#4F46E5',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    flexShrink: 0,
                  }}
                >
                  {item.action}
                </button>
              </div>
            ))}
          </div>
        )}

        {!['Profile', 'Integrations', 'Security'].includes(activeTab) && (
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              border: '1px solid var(--border-color)',
              padding: '60px 24px',
              textAlign: 'center',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚙️</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>{activeTab} Settings</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>Configure your {activeTab.toLowerCase()} preferences here.</div>
          </div>
        )}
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
        background: on ? 'linear-gradient(135deg, #4F46E5, #7C3AED)' : 'var(--border-color)',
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
