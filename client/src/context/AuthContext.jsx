import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'

/*
 * Authentication state. The session itself is an httpOnly cookie set by the API,
 * so on every page load we ask the API who is signed in (/auth/me).
 */
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // loading | authenticated | anonymous
  // true right after Create account, so the app can start the first-time setup (Profile → Goal → Dashboard)
  const [isNewAccount, setIsNewAccount] = useState(false)

  useEffect(() => {
    let active = true
    api('/auth/me')
      .then((d) => active && (setUser(d.user), setStatus('authenticated')))
      .catch(() => active && (setUser(null), setStatus('anonymous')))
    return () => { active = false }
  }, [])

  const login = useCallback(async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } })
    setUser(d.user)
    setIsNewAccount(false)
    setStatus('authenticated')
    return d.user
  }, [])

  const register = useCallback(async (name, email, password) => {
    const d = await api('/auth/register', { method: 'POST', body: { name, email, password } })
    setUser(d.user)
    setIsNewAccount(true)
    setStatus('authenticated')
    return d.user
  }, [])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
    setIsNewAccount(false)
    setStatus('anonymous')
  }, [])

  /* Called when any API request reports the session has ended. */
  const sessionEnded = useCallback(() => {
    setUser(null)
    setIsNewAccount(false)
    setStatus('anonymous')
  }, [])

  const value = useMemo(
    () => ({ user, status, isNewAccount, login, register, logout, setUser, sessionEnded }),
    [user, status, isNewAccount, login, register, logout, sessionEnded],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
