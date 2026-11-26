import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { StationProvider } from './context/StationContext'
import Login            from './pages/Login'
import SignUp           from './pages/SignUp'
import SignUpOTP        from './pages/SignUpOTP'
import ForgotPassword   from './pages/ForgotPassword'
import ForgotOTP        from './pages/ForgotOTP'
import ResetPassword    from './pages/ResetPassword'
import Dashboard        from './pages/Dashboard'
import Profile          from './pages/Profile'
import AdminDashboard   from './pages/AdminDashboard'
import AdminStation     from './pages/AdminStation'
import AdminRegister    from './pages/AdminRegister'

function PrivateRoute({ children }) {
  const urlToken = new URLSearchParams(window.location.search).get('token')
  if (urlToken) localStorage.setItem('token', urlToken)
  return localStorage.getItem('token') ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (!user.is_admin) return <Navigate to="/dashboard" replace />
  } catch {
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  return (
    <ThemeProvider>
      <StationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/"                       element={<Navigate to="/login" replace />} />
            <Route path="/login"                  element={<Login />} />
            <Route path="/signup"                 element={<SignUp />} />
            <Route path="/signup/verify"          element={<SignUpOTP />} />
            <Route path="/forgot-password"        element={<ForgotPassword />} />
            <Route path="/forgot-password/verify" element={<ForgotOTP />} />
            <Route path="/reset-password"         element={<ResetPassword />} />
            <Route path="/dashboard"              element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/profile"                element={<PrivateRoute><Profile /></PrivateRoute>} />
            <Route path="/admin/register"          element={<AdminRegister />} />
            <Route path="/admin"                  element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/station/:device_id" element={<AdminRoute><AdminStation /></AdminRoute>} />
            <Route path="*"                       element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </StationProvider>
    </ThemeProvider>
  )
}
