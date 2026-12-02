/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { loginUser, refreshAccessToken } from '../api/auth'
import { getCurrentUser } from '../api/user'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [accessToken, setAccessToken] = useState(null)
    const [loading, setLoading] = useState(true)

    const hasCheckedSession = useRef(false)

    // Restore an existing session when ALMS starts.
    useEffect(() => {
        if (hasCheckedSession.current) return
        hasCheckedSession.current = true

        async function restoreSession() {
            const storedRefreshToken = sessionStorage.getItem('refreshToken')

            if (!storedRefreshToken) {
                setLoading(false)
                return
            }

            try {
                // Step 1: Get a new access token.
                const tokens = await refreshAccessToken(storedRefreshToken)

                // Step 2: Save the rotated refresh token, if Django returns one.
                if (tokens.refresh) {
                    sessionStorage.setItem('refreshToken', tokens.refresh)
                }

                // Step 3: Identify the user.
                const user = await getCurrentUser(tokens.access)

                // Step 4: Restore authentication state.
                setAccessToken(tokens.access)
                setCurrentUser(user)

            } catch {
                // Invalid or expired session: start logged out.
                sessionStorage.removeItem('refreshToken')
            } finally {
                setLoading(false)
            }
        }

        restoreSession()
    }, [])

    async function login(username, password) {
        setLoading(true)

        try {
            const tokens = await loginUser(username, password)
            const user = await getCurrentUser(tokens.access)

            // Save the refresh token for session restoration.
            sessionStorage.setItem('refreshToken', tokens.refresh)

            setAccessToken(tokens.access)
            setCurrentUser(user)

            return user
        } finally {
            setLoading(false)
        }
    }

    function logout() {
        sessionStorage.removeItem('refreshToken')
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

export function useAuth() {
    return useContext(AuthContext)
}
