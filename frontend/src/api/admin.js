const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

export async function adminRequest(path, accessToken, options = {}) {
    const headers = { Authorization: `Bearer ${accessToken}` }
    let body
    if (options.data instanceof FormData) {
        body = options.data
    } else if (options.data !== undefined) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(options.data)
    }
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: options.method || 'GET',
        headers,
        body,
    })
    if (response.status === 204) return null
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
        const detail = data.detail || Object.values(data).flat().find(value => typeof value === 'string')
        throw new Error(detail || 'The administrative request could not be completed.')
    }
    return data
}

export function getAdminDashboard(accessToken) {
    return adminRequest('/admin/dashboard/', accessToken)
}

export async function downloadAdminSubmission(submission, accessToken) {
    const response = await fetch(`${API_BASE_URL}/submissions/${submission.id}/download/`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!response.ok) throw new Error('Unable to download this submission.')
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = url
    link.download = submission.file_name || 'assignment-submission'
    link.click()
    URL.revokeObjectURL(url)
}
