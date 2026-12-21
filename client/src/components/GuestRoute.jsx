import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// Renders its children only for a signed-out visitor (the login and register pages).
// Waits while the saved session is checked, then sends a signed-in user to the dashboard.
export default function GuestRoute({ children }) {
  const { status } = useAuth()

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        Loading...
      </div>
    )
  }

  if (status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  return children
}
