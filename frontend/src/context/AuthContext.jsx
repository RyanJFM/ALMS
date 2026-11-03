import { createContext, useContext, useState } from 'react'
import { loginUser } from '../api/auth'
import { getCurrentUser } from '../api/user'

// Create a shared authentication context.
const AuthContext = createContext(null)

// Provider makes authentication information available to child components.
export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [accessToken, setAccessToken] = useState(null)
    const [loading, setLoading] = useState(false)

    async function login(username, password) {
        setLoading(true)

        try {
            // Step 1: Authenticate with Django.
            const tokens = await loginUser(username, password)

            // Step 2: Retrieve the logged-in user's information.
            const user = await getCurrentUser(tokens.access)

            // Step 3: Store the results in shared React state.
            setAccessToken(tokens.access)
            setCurrentUser(user)

            return user
        } finally {
            setLoading(false)
        }
    }

    function logout() {
        setCurrentUser(null)
        setAccessToken(null)
    }

    const value = {
        currentUser,
        accessToken,
        loading,
        login,
        logout,
        isAuthenticated: Boolean(currentUser),
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

// Allows components to access the shared authentication information.
export function useAuth() {
    return useContext(AuthContext)
}