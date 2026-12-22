import { useContext } from 'react'
import { AuthContext } from '../context/createAuthContext'

// Returns { user, status, login, register, logout } from the nearest AuthProvider.
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return auth
}
