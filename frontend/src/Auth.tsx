
import { useState } from 'react'
import { loginUser, registerUser, type TavaniUser } from './auth'

interface AuthProps {
  onLogin: (user: TavaniUser, token: string) => void
}

export default function Auth({ onLogin }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (mode === 'register' && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setLoading(true)

    try {
      if (mode === 'register') {
        await registerUser({
          full_name: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
        })
      }

      const result = await loginUser({
        email: email.trim(),
        password,
      })

      onLogin(result.user, result.access_token)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>
          {mode === 'register'
            ? 'Create your TAVANI account'
            : 'Welcome back'}
        </h1>

        <p>
          {mode === 'register'
            ? 'Join the TAVANI community.'
            : 'Sign in to continue to TAVANI.'}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label htmlFor="full-name">Full name</label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
                minLength={2}
                maxLength={100}
                autoComplete="name"
                required
              />

              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Choose a username"
                minLength={3}
                maxLength={50}
                autoComplete="username"
                required
              />
            </>
          )}

          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            autoComplete="off"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            minLength={8}
            autoComplete="off"
            required
          />

          {mode === 'register' && (
            <>
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your password again"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'register'
                ? 'Create Account'
                : 'Log In'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'register'
            ? 'Already have an account?'
            : "Don't have an account?"}{' '}

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'register' ? 'login' : 'register')
              setFullName('')
              setUsername('')
              setEmail('')
              setPassword('')
              setConfirmPassword('')
              setError('')
           }}
          >
            {mode === 'register' ? 'Log In' : 'Create Account'}
          </button>
        </p>

        <button
          type="button"
          className="back-home"
          onClick={() => {
            window.location.href = '/'
          }}
        >
          Back to Home
        </button>
      </section>
    </main>
  )
}
