import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signIn } from '../api/authApi'
import {
  AuthShell, AuthTabs, GoogleBtn, AuthDivider, BtnPrimary, EyeToggle, Err, LogoHeader,
  authCard, inputProps, labelStyle,
} from '../components/ui/AuthShell'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const ip = inputProps()

  async function handleSubmit(e) {
    e.preventDefault(); setError('')
    if (!email.includes('@')) { setError('Enter a valid email address.'); return }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return }
    setLoading(true)
    try {
      const data = await signIn(email, password)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate(data.user.is_admin ? '/admin' : '/dashboard')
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
        <AuthTabs active="login" />
        <GoogleBtn onClick={() => { window.location.href = `${import.meta.env.VITE_API_URL}/api/auth/google` }} />
        <AuthDivider />
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>EMAIL ADDRESS</label>
            <input type="email" placeholder="Enter your email address" value={email}
              onChange={e => { setEmail(e.target.value); setError('') }} required {...ip} />
          </div>
          <div>
            <label style={labelStyle}>PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input type={showPw ? 'text' : 'password'} placeholder="Enter your password" value={password}
                onChange={e => { setPassword(e.target.value); setError('') }} required
                {...ip} style={{ ...ip.style, paddingRight: 42 }} />
              <EyeToggle show={showPw} onToggle={() => setShowPw(s => !s)} />
            </div>
          </div>
          {error && <Err>{error}</Err>}
          <BtnPrimary type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</BtnPrimary>
          <div style={{ textAlign: 'center', fontSize: 12, color: '#666' }}>
            Forgot password?{' '}
            <Link to="/forgot-password" style={{ color: '#059669', textDecoration: 'none', fontWeight: 600 }}>Reset it</Link>
          </div>
        </form>
      </div>
    </AuthShell>
  )
}
