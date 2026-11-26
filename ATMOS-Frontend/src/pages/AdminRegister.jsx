import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminRegister } from '../api/authApi'
import {
  AuthShell, BtnPrimary, EyeToggle, Err, LogoHeader,
  authCard, inputProps, labelStyle,
} from '../components/ui/AuthShell'

export default function AdminRegister() {
  const navigate = useNavigate()
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [secret, setSecret]     = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [showCf, setShowCf]     = useState(false)
  const [showSc, setShowSc]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const ip = inputProps()

  async function handleSubmit(e) {
    e.preventDefault(); setError('')
    if (!name.trim())         { setError('Enter your full name.'); return }
    if (!email.includes('@')) { setError('Enter a valid email address.'); return }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return }
    if (password !== confirm)  { setError('Passwords do not match.'); return }
    if (!secret.trim())       { setError('Admin secret code is required.'); return }
    setLoading(true)
    try {
      const data = await adminRegister(name, email, password, secret)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate('/admin')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div style={authCard}>
        <LogoHeader />

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{
            display: 'inline-block', fontSize: 11, fontWeight: 600,
            letterSpacing: '0.06em', textTransform: 'uppercase',
            background: 'rgba(99,102,241,0.1)', color: '#6366f1',
            padding: '4px 12px', borderRadius: 20, marginBottom: 8,
          }}>
            Admin Portal
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-1)' }}>Create Admin Account</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>
            You need the admin secret code to register
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>FULL NAME</label>
            <input type="text" placeholder="Your full name" value={name}
              onChange={e => { setName(e.target.value); setError('') }} required {...ip} />
          </div>

          <div>
            <label style={labelStyle}>EMAIL ADDRESS</label>
            <input type="email" placeholder="Enter your email" value={email}
              onChange={e => { setEmail(e.target.value); setError('') }} required {...ip} />
          </div>

          <div>
            <label style={labelStyle}>PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input type={showPw ? 'text' : 'password'} placeholder="Create a password" value={password}
                onChange={e => { setPassword(e.target.value); setError('') }} required
                {...ip} style={{ ...ip.style, paddingRight: 42 }} />
              <EyeToggle show={showPw} onToggle={() => setShowPw(s => !s)} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>CONFIRM PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input type={showCf ? 'text' : 'password'} placeholder="Confirm your password" value={confirm}
                onChange={e => { setConfirm(e.target.value); setError('') }} required
                {...ip} style={{ ...ip.style, paddingRight: 42 }} />
              <EyeToggle show={showCf} onToggle={() => setShowCf(s => !s)} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>ADMIN SECRET CODE</label>
            <div style={{ position: 'relative' }}>
              <input type={showSc ? 'text' : 'password'} placeholder="Enter the admin secret" value={secret}
                onChange={e => { setSecret(e.target.value); setError('') }} required
                {...ip} style={{ ...ip.style, paddingRight: 42 }} />
              <EyeToggle show={showSc} onToggle={() => setShowSc(s => !s)} />
            </div>
          </div>

          {error && <Err>{error}</Err>}

          <BtnPrimary type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Admin Account'}
          </BtnPrimary>

          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
            Already have an admin account?{' '}
            <span
              onClick={() => navigate('/login')}
              style={{ color: '#6366f1', cursor: 'pointer', fontWeight: 600 }}
            >Sign in</span>
          </div>
        </form>
      </div>
    </AuthShell>
  )
}
