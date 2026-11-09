const API_BASE_URL = 'http://localhost:8001/api'

export async function getAssignments(accessToken) {
    const response = await fetch(`${API_BASE_URL}/assignments/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
    })

    if (!response.ok) {
        throw new Error('Unable to retrieve assignments.')
    }

    return await response.json()
}