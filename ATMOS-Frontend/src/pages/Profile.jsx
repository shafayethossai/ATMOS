import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AtmosLogo } from '../assets/AtmosLogo'
import { EyeToggle, PasswordStrength } from '../components/ui/AuthShell'
import { useTheme } from '../context/ThemeContext'
import { Moon, Sun } from 'lucide-react'
import { getMe, updateProfile, changePassword, uploadAvatar } from '../api/profileApi'

const labelStyle = {
  fontSize: 11, color: 'var(--text-3)', display: 'block',
  marginBottom: 6, fontFamily: 'var(--font-mono)',
  letterSpacing: '0.06em', fontWeight: 600,
}

const cardStyle = {
  background: 'var(--surface)', border: '1px solid var(--border)',
  borderRadius: 16, padding: '28px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
}

const LOCATION_GROUPS = [
  {
    label: 'North & East Dhaka  —  Dhaka station',
    mlStation: 'Dhaka',
    areas: ['Bashundhara', 'Uttara', 'Gulshan', 'Banani', 'Baridhara', 'Badda', 'Khilkhet', 'Rampura', 'Khilgaon'],
  },
  {
    label: 'West & Central Dhaka  —  Dhaka station',
    mlStation: 'Dhaka',
    areas: ['Mirpur', 'Dhanmondi', 'Mohammadpur', 'Shyamoli', 'Adabor', 'Kafrul', 'Agargaon'],
  },
  {
    label: 'South Dhaka  —  Azimpur station',
    mlStation: 'Azimpur',
    areas: ['Azimpur', 'Lalbagh', 'Old Dhaka', 'Sutrapur', 'Wari'],
  },
  {
    label: 'City Centre  —  Paltan station',
    mlStation: 'Paltan',
    areas: ['Paltan', 'Motijheel', 'Shahbagh', 'Ramna', 'Segunbagicha'],
  },
  {
    label: 'Tongi / Gazipur  —  Tungi station',
    mlStation: 'Tungi',
    areas: ['Tongi', 'Gazipur', 'Ashulia', 'Savar'],
  },
]

function getMLStation(area) {
  if (!area) return null
  const lower = area.toLowerCase()
  for (const g of LOCATION_GROUPS) {
    if (g.areas.some(a => a.toLowerCase() === lower)) return g.mlStation
  }
  return 'Dhaka'
}

function ProfileInput({ label, ...props }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input style={{
        width: '100%', padding: '10px 14px',
        border: '1px solid var(--border)', borderRadius: 10,
        fontSize: 14, fontFamily: 'var(--font-sans)',
        color: 'var(--text-1)', background: 'var(--surface-2)',
        outline: 'none', boxSizing: 'border-box',
        transition: 'border-color 0.2s',
      }}
        onFocus={e => (e.currentTarget.style.borderColor = '#2563eb')}
        onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
        {...props}
      />
    </div>
  )
}

export default function Profile() {
  const navigate            = useNavigate()
  const { theme, setTheme } = useTheme()
  const fileRef             = useRef(null)

  const [email, setEmail]         = useState('')
  const [name, setName]           = useState('')
  const [location, setLocation]   = useState('')
  const [photo, setPhoto]         = useState(null)
  const [saved, setSaved]         = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving]       = useState(false)

  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw]         = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [showCur, setShowCur]     = useState(false)
  const [showNew, setShowNew]     = useState(false)
  const [showCf, setShowCf]       = useState(false)
  const [pwError, setPwError]     = useState('')
  const [pwSaved, setPwSaved]     = useState(false)
  const [pwSaving, setPwSaving]   = useState(false)

  // load user on mount
  useEffect(() => {
    getMe().then(u => {
      setName(u.name ?? '')
      setEmail(u.email ?? '')
      setLocation(u.location ?? '')
      if (u.avatar_url) setPhoto(u.avatar_url)
    }).catch(() => {})
  }, [])

  async function handlePhoto(e) {
    const file = e.target.files?.[0]; if (!file) return
    // show preview immediately
    const reader = new FileReader()
    reader.onload = ev => setPhoto(ev.target.result)
    reader.readAsDataURL(file)
    // upload to Cloudinary via backend
    try {
      const data = await uploadAvatar(file)
      setPhoto(data.avatar_url)
    } catch (err) {
      console.error('Avatar upload failed:', err.message)
    }
  }

  async function saveProfile() {
    setSaveError(''); setSaving(true)
    try {
      await updateProfile(name, location)
      setSaved(true); setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function savePassword() {
    setPwError('')
    if (!currentPw)          { setPwError('Enter your current password.'); return }
    if (newPw.length < 8)    { setPwError('New password must be at least 8 characters.'); return }
    if (newPw !== confirmPw) { setPwError('Passwords do not match.'); return }
    setPwSaving(true)
    try {
      await changePassword(currentPw, newPw)
      setPwSaved(true); setCurrentPw(''); setNewPw(''); setConfirmPw('')
      setTimeout(() => setPwSaved(false), 2500)
    } catch (err) {
      setPwError(err.message)
    } finally {
      setPwSaving(false)
    }
  }

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  const initials = name ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'SU'
  const mlStation = getMLStation(location)

  const STATS = [
    { label: 'DAYS MONITORED', value: '47',  sub: 'Since device setup' },
    { label: 'AVG AQI · OCT',  value: '148', sub: 'Sensitive Groups range', color: '#FF7E00' },
    { label: 'BEST DAY',       value: '62',  sub: 'Oct 3 · Moderate',       color: '#22c55e' },
    { label: 'PURIFIER SESSIONS', value: '23', sub: 'Total cycles logged' },
  ]

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)', overflow: 'hidden' }}>

      {/* Navbar */}
      <header style={{
        background: 'var(--surface)', borderBottom: '1px solid var(--border)',
        height: 68, padding: '0 28px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div
          onClick={() => navigate('/dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
        >
          <AtmosLogo size={80} />
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: 'var(--text-1)', lineHeight: 1, letterSpacing: '0.05em' }}>ATMOS</div>
            <div style={{ fontSize: 8.5, color: 'var(--text-3)', marginTop: 3, letterSpacing: '0.08em', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>Air Quality Monitoring</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => setTheme(nextTheme)} style={{
            background: 'var(--surface-2)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '7px 8px', cursor: 'pointer', color: 'var(--text-2)',
            display: 'flex', alignItems: 'center',
          }}>
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button onClick={() => navigate('/dashboard')} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'var(--surface-2)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '7px 14px', fontSize: 13,
            fontFamily: 'var(--font-mono)', color: 'var(--text-2)', cursor: 'pointer',
          }}>
            ← Dashboard
          </button>
        </div>
      </header>

      {/* Page header */}
      <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '20px 28px', flexShrink: 0 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            onClick={() => fileRef.current?.click()}
            title="Click to upload photo"
            style={{ position: 'relative', width: 64, height: 64, borderRadius: '50%', flexShrink: 0, cursor: 'pointer', overflow: 'hidden', border: '2px solid var(--border)' }}
          >
            {photo
              ? <img src={photo} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #2563eb, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#fff' }}>{initials}</div>
            }
            <div
              style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '0')}
            >
              <span style={{ fontSize: 18 }}>📷</span>
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhoto} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-1)' }}>{name || 'My Profile'}</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>{email}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {mlStation && (
                <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '3px 10px', borderRadius: 20, letterSpacing: '0.05em', background: 'rgba(37,99,235,.12)', color: '#60a5fa', border: '1px solid rgba(37,99,235,.22)' }}>
                  ⬡ {mlStation} Station · ML Forecast
                </span>
              )}
              <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '3px 10px', borderRadius: 20, letterSpacing: '0.05em', background: 'var(--surface-2)', color: 'var(--text-3)', border: '1px solid var(--border)' }}>
                Member since Jan 2026
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {STATS.map((s, i) => (
            <div key={s.label} style={{ padding: '16px 20px', borderRight: i < 3 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-3)', letterSpacing: '0.08em' }}>{s.label}</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', color: s.color ?? 'var(--text-1)', lineHeight: 1.2, marginTop: 4 }}>{s.value}</div>
              <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 3 }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scrollable content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Account details */}
          <div style={cardStyle}>
            <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-2)', letterSpacing: '0.07em', marginBottom: 20 }}>ACCOUNT DETAILS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <ProfileInput label="FULL NAME" value={name} onChange={e => setName(e.target.value)} />
              <ProfileInput label="EMAIL ADDRESS" value={email} readOnly
                style={{ color: 'var(--text-3)', cursor: 'not-allowed' }}
                onFocus={undefined} onBlur={undefined}
              />
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>LOCATION</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14, pointerEvents: 'none', zIndex: 1 }}>📍</span>
                  <select
                    value={location} onChange={e => setLocation(e.target.value)}
                    style={{
                      width: '100%', padding: '10px 36px 10px 34px',
                      border: '1px solid var(--border)', borderRadius: 10,
                      fontSize: 14, fontFamily: 'var(--font-sans)',
                      color: location ? 'var(--text-1)' : 'var(--text-3)',
                      background: 'var(--surface-2)', outline: 'none',
                      boxSizing: 'border-box', cursor: 'pointer', appearance: 'none',
                    }}
                    onFocus={e => (e.currentTarget.style.borderColor = '#2563eb')}
                    onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                  >
                    <option value="">— Select your area —</option>
                    {LOCATION_GROUPS.map(group => (
                      <optgroup key={group.label} label={group.label}>
                        {group.areas.map(area => (
                          <option key={area} value={area}>{area}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-3)', fontSize: 12 }}>▾</span>
                </div>
                {location && (
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
                    <span>ML forecast from</span>
                    <span style={{
                      padding: '1px 8px', borderRadius: 6, fontSize: 9, fontWeight: 600,
                      background: 'rgba(37,99,235,.1)', color: '#2563eb',
                      border: '1px solid rgba(37,99,235,.2)',
                    }}>
                      {getMLStation(location)} station
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={saveProfile} disabled={saving} style={{
                background: '#2563eb', color: '#fff', border: 'none',
                borderRadius: 10, padding: '10px 24px',
                fontSize: 13, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}>{saving ? 'Saving…' : 'Save Changes'}</button>
              {saved && <span style={{ fontSize: 12, color: '#059669', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>✓ Saved</span>}
              {saveError && <span style={{ fontSize: 12, color: '#dc2626', fontFamily: 'var(--font-mono)' }}>{saveError}</span>}
            </div>
          </div>

          {/* Password change */}
          <div style={cardStyle}>
            <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-2)', letterSpacing: '0.07em', marginBottom: 20 }}>RESET PASSWORD</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>CURRENT PASSWORD</label>
                <div style={{ position: 'relative' }}>
                  <input type={showCur ? 'text' : 'password'} value={currentPw}
                    onChange={e => setCurrentPw(e.target.value)} placeholder="Enter your current password"
                    style={{ width: '100%', padding: '10px 42px 10px 14px', border: '1px solid var(--border)', borderRadius: 10, fontSize: 14, fontFamily: 'var(--font-sans)', color: 'var(--text-1)', background: 'var(--surface-2)', outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => (e.currentTarget.style.borderColor = '#2563eb')}
                    onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                  />
                  <EyeToggle show={showCur} onToggle={() => setShowCur(s => !s)} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelStyle}>NEW PASSWORD</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showNew ? 'text' : 'password'} value={newPw}
                      onChange={e => setNewPw(e.target.value)} placeholder="Create a new password"
                      style={{ width: '100%', padding: '10px 42px 10px 14px', border: '1px solid var(--border)', borderRadius: 10, fontSize: 14, fontFamily: 'var(--font-sans)', color: 'var(--text-1)', background: 'var(--surface-2)', outline: 'none', boxSizing: 'border-box' }}
                      onFocus={e => (e.currentTarget.style.borderColor = '#2563eb')}
                      onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                    />
                    <EyeToggle show={showNew} onToggle={() => setShowNew(s => !s)} />
                  </div>
                  <PasswordStrength password={newPw} />
                </div>
                <div>
                  <label style={labelStyle}>CONFIRM PASSWORD</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showCf ? 'text' : 'password'} value={confirmPw}
                      onChange={e => setConfirmPw(e.target.value)} placeholder="Confirm your new password"
                      style={{ width: '100%', padding: '10px 42px 10px 14px', border: `1px solid ${confirmPw && confirmPw !== newPw ? '#dc2626' : 'var(--border)'}`, borderRadius: 10, fontSize: 14, fontFamily: 'var(--font-sans)', color: 'var(--text-1)', background: 'var(--surface-2)', outline: 'none', boxSizing: 'border-box' }}
                      onFocus={e => (e.currentTarget.style.borderColor = '#2563eb')}
                      onBlur={e => (e.currentTarget.style.borderColor = confirmPw && confirmPw !== newPw ? '#dc2626' : 'var(--border)')}
                    />
                    <EyeToggle show={showCf} onToggle={() => setShowCf(s => !s)} />
                  </div>
                  {confirmPw && confirmPw !== newPw && (
                    <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4, fontFamily: 'var(--font-mono)' }}>Passwords do not match</div>
                  )}
                </div>
              </div>

              {pwError && (
                <div style={{ fontSize: 12, color: '#dc2626', fontFamily: 'var(--font-mono)', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px' }}>
                  {pwError}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button onClick={savePassword} disabled={pwSaving} style={{
                  background: 'var(--text-1)', color: 'var(--bg)', border: 'none',
                  borderRadius: 10, padding: '10px 24px',
                  fontSize: 13, fontWeight: 600, cursor: pwSaving ? 'not-allowed' : 'pointer',
                  opacity: pwSaving ? 0.7 : 1,
                }}>{pwSaving ? 'Updating…' : 'Update Password'}</button>
                {pwSaved && <span style={{ fontSize: 12, color: '#059669', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>✓ Password updated</span>}
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  )
}
