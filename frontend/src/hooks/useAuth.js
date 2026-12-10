import { useEffect, useState } from 'react'
import {
  signIn,
  signUp,
  confirmSignUp,
  signOut,
  fetchAuthSession,
  getCurrentUser,
} from 'aws-amplify/auth'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function restoreSession() {
      try {
        const session = await fetchAuthSession()

        if (session.tokens?.accessToken) {
          const currentUser = await getCurrentUser()
          setUser(currentUser)
        }
      } catch (err) {
        console.error('Unable to restore session:', err)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  async function register(email, password) {
    setError('')

    try {
      return await signUp({
        username: email.trim(),
        password,
        options: {
          userAttributes: {
            email: email.trim(),
          },
        },
      })
    } catch (err) {
      setError(err.message || 'Unable to create account.')
      throw err
    }
  }

  async function verifyEmail(email, code) {
    setError('')

    try {
      return await confirmSignUp({
        username: email.trim(),
        confirmationCode: code.trim(),
      })
    } catch (err) {
      setError(err.message || 'Email verification failed.')
      throw err
    }
  }

  async function login(email, password) {
    setError('')

    try {
      const result = await signIn({
        username: email.trim(),
        password,
      })

      if (result.isSignedIn) {
        const currentUser = await getCurrentUser()
        setUser(currentUser)
      }

      return result
    } catch (err) {
      setError(err.message || 'Unable to sign in.')
      throw err
    }
  }

  async function logout() {
    setError('')

    try {
      await signOut()
      setUser(null)
    } catch (err) {
      setError(err.message || 'Unable to sign out.')
      throw err
    }
  }

  return {
    user,
    loading,
    error,
    register,
    verifyEmail,
    login,
    logout,
    isAuthenticated: Boolean(user),
  }
}
