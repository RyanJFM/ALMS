const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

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

// Create a new assignment.
export async function createAssignment(assignmentData, accessToken) {
    const response = await fetch(`${API_BASE_URL}/assignments/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(assignmentData),
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.due_date?.[0] ||
            data.course?.[0] ||
            'Unable to create assignment.'
        )
    }

    return data
}

// Update an existing assignment.
export async function updateAssignment(assignmentId, assignmentData, accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/assignments/${assignmentId}/`,
        {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(assignmentData),
        }
    )

    const data = await response.json()

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.due_date?.[0] ||
            data.course?.[0] ||
            'Unable to update assignment.'
        )
    }

    return data
}

// Delete an existing assignment.
export async function deleteAssignment(assignmentId, accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/assignments/${assignmentId}/`,
        {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        }
    )

    if (!response.ok) {
        let data = {}

        try {
            data = await response.json()
        } catch {
            // DELETE responses may not contain a JSON body.
        }

        throw new Error(
            data.detail || 'Unable to delete assignment.'
        )
    }

    return true
}
