import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// Renders its children only for a signed-in user.
// Waits while the saved session is checked, then sends anonymous visitors to /login.
export default function ProtectedRoute({ children }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        Loading...
      </div>
    )
  }

  if (status === 'anonymous') {
    // Remember where the user was going so login can send them back.
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}
