import { fetchAuthSession } from 'aws-amplify/auth'

const API_URL = import.meta.env.VITE_API_URL

const METRICS_API_URL =
  import.meta.env.VITE_METRICS_API_URL ||
  API_URL.replace(/\/deployments\/?$/, '/metrics')

async function authenticatedFetch(url) {
  const session = await fetchAuthSession()
  const token = session.tokens?.accessToken?.toString()

  if (!token) {
    throw new Error('Authentication required. Please sign in again.')
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401 || response.status === 403) {
    throw new Error('Access denied. Please sign in again.')
  }

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`)
  }

  return response.json()
}

export function getDeployments() {
  return authenticatedFetch(API_URL)
}

export function getMetrics() {
  return authenticatedFetch(METRICS_API_URL)
}
