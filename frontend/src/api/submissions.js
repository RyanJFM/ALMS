const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

async function readResponse(response, fallback) {
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
        throw new Error(data.detail || data.file?.[0] || data.mark?.[0] || fallback)
    }
    return data
}

export async function getSubmissions(accessToken) {
    const response = await fetch(`${API_BASE_URL}/submissions/`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    })
    return readResponse(response, 'Unable to retrieve submissions.')
}

export async function submitAssignment(assignmentId, file, accessToken) {
    const formData = new FormData()
    formData.append('assignment_id', assignmentId)
    formData.append('file', file)
    const response = await fetch(`${API_BASE_URL}/submissions/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
    })
    return readResponse(response, 'Unable to submit this assignment.')
}

export async function getAssignmentSubmissions(assignmentId, accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/assignments/${assignmentId}/submissions/`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    return readResponse(response, 'Unable to retrieve this assignment roster.')
}

export async function gradeSubmission(submissionId, grade, accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/submissions/${submissionId}/grade/`,
        {
            method: 'PATCH',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(grade),
        }
    )
    return readResponse(response, 'Unable to save this grade.')
}

export async function downloadSubmission(submissionId, filename, accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/submissions/${submissionId}/download/`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.detail || 'Unable to download this submission.')
    }
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = url
    link.download = filename || 'assignment-submission'
    link.click()
    URL.revokeObjectURL(url)
}
