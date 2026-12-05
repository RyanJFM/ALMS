const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

// exporting makes loginUser avalible for other files
export async function loginUser(username, password) {
    // by using API_BASE_URL we tell where the back end is from a varible
    // we send a HTTP request to django using fetch
    const response = await fetch(`${API_BASE_URL}/token/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        // we convert Javascript object into a Json formatted string
        // so we can send it in HTTP request body
        body: JSON.stringify({
            username,
            password,
        }),
    })

    // waits to see if the user is authenticated via JWT
    // by using  .json() we parsen the json formatted string into a Javascript object
    const data = await response.json()
    // if the user was unable to be authenticated
    // we check if the HTTP response status is between 200 - 299
    if (!response.ok) {
        throw new Error('Invalid username or password.')
    }
    // if django authenticates the user this returns the acess and refresh tokens
    return data
}

export async function refreshAccessToken(refreshToken) {
    const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            refresh: refreshToken,
        }),
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error('Session expired. Please log in again.')
    }

    return data
}
