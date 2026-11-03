import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function ProtectedRoute({ allowedRoles }) {
    const { currentUser, loading } = useAuth()

    // Wait while authentication is being processed.
    if (loading) {
        return <p>Loading...</p>
    }

    // Redirect unauthenticated users to login.
    if (!currentUser) {
        return <Navigate to="/login" replace />
    }

    // Check whether the user's role is allowed.
    if (!allowedRoles.includes(currentUser.role)) {
        return <Navigate to="/login" replace />
    }

    // Allow access to the requested page.
    return <Outlet />
}

export default ProtectedRoute  


