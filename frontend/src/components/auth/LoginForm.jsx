import { useState } from 'react'
import { loginUser } from '../../api/auth'
import { getCurrentUser } from '../../api/user'

function LoginForm() {
  // Store the values entered by the user
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  // Track login status and errors
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tokens, setTokens] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)

  // Handle form submission
  async function handleSubmit(event) {
    // Prevent the browser's default form submission
    event.preventDefault()

    setError('')
    setLoading(true)
    // attempt to login
    try {
      const data = await loginUser(username, password)

      // Use the access token to identify the logged-in user.
      const user = await getCurrentUser(data.access)

      setTokens(data)
      setCurrentUser(user)
      setPassword('')
    } catch (err) {
      // Display authentication errors
      setError(err.message)
      // stop loading regardless of the outcome
    } finally {
      // Stop the loading state regardless of the result
      setLoading(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="username">Username</label>

        <input
          id="username"
          name="username"
          type="text"
          placeholder="Enter your username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="password">Password</label>

        <input
          id="password"
          name="password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>

      {error && <p className="error-message">{error}</p>}

      <button
        type="submit"
        className="login-button"
        disabled={loading}
      >
        {loading ? 'Signing in...' : 'Sign in'}
        {!loading && <span aria-hidden="true">→</span>}
      </button>

      {currentUser && (
          <div className="success-message">
              <p>Login successful!</p>
              <p>Username: {currentUser.username}</p>
              <p>Role: {currentUser.role}</p>
          </div>
      )}

      {tokens && (
        <p className="success-message">
          Login successful! JWT authentication completed.
        </p>
      )}
    </form>
  )
}

export default LoginForm