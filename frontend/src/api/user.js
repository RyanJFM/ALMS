const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

export async function getCurrentUser(accessToken) {
    const response = await fetch(`${API_BASE_URL}/me/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
    })

    if (!response.ok) {
        throw new Error('Unable to retrieve user information.')
    }

    return await response.json()
}
