import { useState } from 'react'
import { loginUser } from '../../api/auth'

function LoginForm() {
  // Store the values entered by the user
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  // Track login status and errors
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tokens, setTokens] = useState(null)

  // Handle form submission
  async function handleSubmit(event) {
    // Prevent the browser's default form submission
    event.preventDefault()

    setError('')
    setLoading(true)
    // attempt to login
    try {
      // Call our API function to authenticate the user
      const data = await loginUser(username, password)

      // Store the returned JWT tokens in React state
      setTokens(data)

      // Clear the password after successful login
      setPassword('')

      console.log('Login successful!')
      // handle errors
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

      {tokens && (
        <p className="success-message">
          Login successful! JWT authentication completed.
        </p>
      )}
    </form>
  )
}

export default LoginForm