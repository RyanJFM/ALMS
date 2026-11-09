const API_BASE_URL = 'http://localhost:8001/api'

export async function getEnrollments(accessToken) {
    const response = await fetch(`${API_BASE_URL}/enrollments/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
    })

    if (!response.ok) {
        throw new Error('Unable to retrieve your enrolled courses.')
    }

    return await response.json()
}