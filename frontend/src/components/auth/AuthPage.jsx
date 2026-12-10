import { useState } from 'react'
import './AuthPage.css'

export default function AuthPage({ login, register, verifyEmail }) {

  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function clearMessages() {
    setMessage('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    clearMessages()
    setLoading(true)

    try {
      if (mode === 'signup') {
        const result = await register(email, password)

        if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
          setMode('confirm')
          setMessage('Verification code sent to your email.')
        } else {
          setMode('signin')
          setMessage('Account created. Please sign in.')
        }
      } else if (mode === 'confirm') {
        await verifyEmail(email, code)
        setMode('signin')
        setPassword('')
        setCode('')
        setMessage('Email verified. Please sign in.')
      } else {
        const result = await login(email, password)

        if (!result.isSignedIn) {
          setError(
            `Additional sign-in step required: ${result.nextStep.signInStep}`,
          )
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="brand-icon">C</div>
          <h1>CloudPulse</h1>
        </div>

        <h2>
          {mode === 'signup'
            ? 'Create your account'
            : mode === 'confirm'
              ? 'Verify your email'
              : 'Welcome back'}
        </h2>

        <p className="auth-subtitle">
          {mode === 'signup'
            ? 'Create an account to access your workspace.'
            : mode === 'confirm'
              ? 'Enter the verification code sent to your email.'
              : 'Sign in to access your CloudPulse dashboard.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="auth-email">Email address</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            disabled={mode === 'confirm'}
          />

          {mode !== 'confirm' && (
            <>
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete={
                  mode === 'signup' ? 'new-password' : 'current-password'
                }
                minLength={8}
                required
              />
              {mode === 'signup' && (
                <small className="auth-hint">
                  Use at least 8 characters, including uppercase, lowercase,
                  number and symbol.
                </small>
              )}
            </>
          )}

          {mode === 'confirm' && (
            <>
              <label htmlFor="auth-code">Verification code</label>
              <input
                id="auth-code"
                type="text"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Enter verification code"
                autoComplete="one-time-code"
                required
              />
            </>
          )}

          {error && <p className="auth-error">{error}</p>}
          {message && <p className="auth-message">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create account'
                : mode === 'confirm'
                  ? 'Verify email'
                  : 'Sign in'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signin' && (
            <p>
              New to CloudPulse?{' '}
              <button
                type="button"
                onClick={() => {
                  clearMessages()
                  setMode('signup')
                }}
              >
                Create account
              </button>
            </p>
          )}

          {mode === 'signup' && (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  clearMessages()
                  setMode('signin')
                }}
              >
                Sign in
              </button>
            </p>
          )}

          {mode === 'confirm' && (
            <p>
              <button
                type="button"
                onClick={() => {
                  clearMessages()
                  setMode('signup')
                }}
              >
                Back to sign up
              </button>
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
