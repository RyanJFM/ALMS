const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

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

async function updateEnrollmentStatus(enrollmentId, action, accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/enrollments/${enrollmentId}/${action}/`,
        {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
        }
    )

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.detail || `Unable to ${action} enrollment.`)
    }

    return data
}

export async function approveEnrollment(enrollmentId, accessToken) {
    return updateEnrollmentStatus(enrollmentId, 'approve', accessToken)
}

export async function rejectEnrollment(enrollmentId, accessToken) {
    return updateEnrollmentStatus(enrollmentId, 'reject', accessToken)
}

// STUDENT: Request to join a course.
export async function requestEnrollment(courseId, accessToken) {
    const response = await fetch(`${API_BASE_URL}/enrollments/join/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            course_id: courseId,
        }),
    })

    const data = await response.json()

    if (!response.ok) {
        const message =
            typeof data === 'string'
                ? data
                : data.detail || 'Unable to request enrollment.'

        throw new Error(message)
    }

    return data
}
