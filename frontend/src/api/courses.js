const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

// Fetch courses available to the logged-in user.
// Django automatically filters courses based on the user's role.
export async function getCourses(accessToken) {
    const response = await fetch(`${API_BASE_URL}/courses/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
    })

    if (!response.ok) {
        throw new Error('Unable to retrieve your courses.')
    }

    return await response.json()
}

// Fetch every course listed in the student catalog.
export async function getCourseCatalog(accessToken) {
    const response = await fetch(`${API_BASE_URL}/courses/catalog/`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
    })

    if (!response.ok) {
        throw new Error('Unable to retrieve the course catalog.')
    }

    return await response.json()
}
